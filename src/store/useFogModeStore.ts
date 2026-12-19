import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  buildSmartAlert,
  shouldEmitStatusChangeAlert,
} from '../services/alertService';
import { publishPublicPickupSnapshot } from '../services/pickupApiService';
import { fogApiClient } from '../services/fogApiClient';
import {
  AlertItem,
  AppSettings,
  ConnectionJourney,
  ConnectionStatus,
  Language,
  TransferProfileId,
} from '../types/fogMode';
import { evaluateConnection, TRANSFER_PROFILE_MINUTES } from '../utils/connectionEngine';

interface FogModeStore {
  journeys: ConnectionJourney[];
  activeJourneyId: string | null;
  alerts: AlertItem[];
  settings: AppSettings;
  lastKnownStatusByJourney: Record<string, ConnectionStatus>;

  setLanguage: (lang: Language) => void;
  setActiveJourney: (journeyId: string) => void;
  syncJourneyWithBackend: (journeyId: string) => Promise<void>;
  addJourney: (journey: ConnectionJourney) => void;
  updateJourney: (journeyId: string, patch: Partial<ConnectionJourney>) => void;
  deleteJourney: (journeyId: string) => void;
  updateDelaysAndBuffers: (
    journeyId: string,
    patch: {
      delayA?: number | null;
      delayB?: number | null;
      platformA?: string;
      platformB?: string;
      coachA?: string;
      coachB?: string;
      transferProfile?: TransferProfileId;
      transferMinutes?: number;
      platformWalkMinutes?: number;
      footbridgeMinutes?: number;
      winterBufferMinutes?: number;
      winterBufferEnabled?: boolean;
      safetyMarginMinutes?: number;
      dataAgeMinutes?: number;
      lastUpdatedA?: string | null;
      lastUpdatedB?: string | null;
      dataUnavailable?: boolean;
      apiError?: string | null;
      dataSource?: ConnectionJourney['dataSource'];
    }
  ) => void;
  markAlertRead: (alertId: string) => void;
  markAllAlertsRead: () => void;
  receiveAlert: (alert: AlertItem) => void;
  clearAlerts: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  clearAllLocalData: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  defaultTransferProfile: 'normal',
  defaultWinterBufferMinutes: 20,
  defaultSafetyMarginMinutes: 5,
  defaultPlatformWalkMinutes: 5,
  defaultFootbridgeMinutes: 5,
  inAppAlerts: true,
  emailAlerts: false,
  emailAddress: '',
};

function buildAlertFromEvaluation(
  journey: ConnectionJourney,
  existingAlerts: AlertItem[],
  lang: Language,
  prevStatus?: ConnectionStatus
): AlertItem | null {
  if (!journey.inAppAlerts) return null;
  const evalRes = evaluateConnection(journey);
  if (!shouldEmitStatusChangeAlert(journey.id, evalRes.status, existingAlerts, prevStatus)) {
    return null;
  }
  return buildSmartAlert(journey, evalRes, { prevStatus, lang, source: 'MOCK_LOCAL' });
}

export const useFogModeStore = create<FogModeStore>()(
  persist(
    (set) => ({
      // Start completely empty on first launch: no fake journeys, no fake PNRs, no invented alerts.
      journeys: [],
      activeJourneyId: null,
      alerts: [],
      settings: DEFAULT_SETTINGS,
      lastKnownStatusByJourney: {},

      setLanguage: (language) =>
        set((state) => ({
          settings: { ...state.settings, language },
        })),

      setActiveJourney: (journeyId) => set({ activeJourneyId: journeyId }),

      syncJourneyWithBackend: async (journeyId) => {
        try {
          let status: any;
          try {
            status = await fogApiClient.getStatus(journeyId);
          } catch (err: any) {
            if (String(err?.message || '').includes('404')) {
              const local = useFogModeStore
                .getState()
                .journeys.find((j) => j.id === journeyId);
              if (local) {
                const parseMin = (hhmm?: string, fallback = 450) => {
                  if (!hhmm || !hhmm.includes(':')) return fallback;
                  const [h, m] = hhmm.split(':').map(Number);
                  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : fallback;
                };
                const aArrMin = parseMin(local.trainA.scheduledTime, 450);
                let bDepMin = parseMin(local.trainB.scheduledTime, 505);
                if (bDepMin < aArrMin) bDepMin += 1440;
                await fogApiClient.createTrip({
                  trip_id: local.id,
                  share_token: local.shareToken,
                  trainA: local.trainA.trainNumber || local.trainA.trainNumberOrName,
                  trainB: local.trainB.trainNumber || local.trainB.trainNumberOrName,
                  station: local.connectingStation,
                  dest: local.trainB.toStation,
                  date: local.journeyDate,
                  aArrMin,
                  bDepMin,
                  transferMin: local.transferMinutes,
                  profile: local.transferProfile,
                  ticketType: local.ticketRelationship,
                  email: local.emailAddress,
                });
                status = await fogApiClient.getStatus(journeyId);
              }
            }
            if (!status) throw err;
          }

          set((state) => ({
            journeys: state.journeys.map((j) =>
              j.id === journeyId
                ? {
                    ...j,
                    trainA: {
                      ...j.trainA,
                      expectedDelayMinutes: status.trainA?.delayMinutes ?? j.trainA.expectedDelayMinutes,
                      platform: status.trainA?.platform ?? j.trainA.platform,
                      lastUpdated: status.trainA?.lastUpdatedIso ?? j.trainA.lastUpdated,
                    },
                    trainB: {
                      ...j.trainB,
                      expectedDelayMinutes: status.trainB?.delayMinutes ?? j.trainB.expectedDelayMinutes,
                      lastUpdated: status.trainB?.lastUpdatedIso ?? j.trainB.lastUpdated,
                    },
                    dataSource: (status.trainA?.source === 'SIMULATED' ? 'SIMULATED' : 'LIVE') as ConnectionJourney['dataSource'],
                  }
                : j
            ),
          }));
        } catch {
          // Keep local state if backend is unreachable
        }
      },

      addJourney: (journey) =>
        set((state) => {
          const evalRes = evaluateConnection(journey);
          const storedJourney: ConnectionJourney = {
            ...journey,
            lastKnownStatus:
              evalRes.status !== 'UNCERTAIN'
                ? evalRes.status
                : journey.lastKnownStatus,
          };
          const initialAlert = buildAlertFromEvaluation(
            storedJourney,
            state.alerts,
            state.settings.language
          );
          publishPublicPickupSnapshot(storedJourney);
          const parseMin = (hhmm?: string, fallback = 450) => {
            if (!hhmm || !hhmm.includes(':')) return fallback;
            const [h, m] = hhmm.split(':').map(Number);
            return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : fallback;
          };
          const aArrMin = parseMin(storedJourney.trainA.scheduledTime, 450);
          let bDepMin = parseMin(storedJourney.trainB.scheduledTime, 505);
          if (bDepMin < aArrMin) bDepMin += 1440; // Next-day departure offset

          void fogApiClient
            .createTrip({
              trip_id: storedJourney.id,
              share_token: storedJourney.shareToken,
              trainA: storedJourney.trainA.trainNumber || storedJourney.trainA.trainNumberOrName,
              trainB: storedJourney.trainB.trainNumber || storedJourney.trainB.trainNumberOrName,
              station: storedJourney.connectingStation,
              dest: storedJourney.trainB.toStation,
              date: storedJourney.journeyDate,
              aArrMin,
              bDepMin,
              transferMin: storedJourney.transferMinutes,
              profile: storedJourney.transferProfile,
              ticketType: storedJourney.ticketRelationship,
              email: storedJourney.emailAddress,
            })
            .catch(() => {
              // Offline / local fallback already saved in Zustand
            });
          return {
            journeys: [storedJourney, ...state.journeys],
            activeJourneyId: storedJourney.id,
            alerts: initialAlert ? [initialAlert, ...state.alerts].slice(0, 50) : state.alerts,
            lastKnownStatusByJourney: {
              ...state.lastKnownStatusByJourney,
              [storedJourney.id]: evalRes.status,
            },
          };
        }),

      updateJourney: (journeyId, patch) =>
        set((state) => {
          const prevStatus = state.lastKnownStatusByJourney[journeyId];
          const nextJourneys = state.journeys.map((j) =>
            j.id === journeyId
              ? {
                  ...j,
                  ...patch,
                  lastUpdatedMinutesAgo: 0,
                  lastUpdatedAtIso: new Date().toISOString(),
                }
              : j
          );
          const updated = nextJourneys.find((j) => j.id === journeyId);
          if (!updated) return { journeys: nextJourneys };
          const evalRes = evaluateConnection(updated);
          const alert = buildAlertFromEvaluation(
            updated,
            state.alerts,
            state.settings.language,
            prevStatus
          );
          publishPublicPickupSnapshot(updated);
          return {
            journeys: nextJourneys,
            alerts: alert ? [alert, ...state.alerts].slice(0, 50) : state.alerts,
            lastKnownStatusByJourney: {
              ...state.lastKnownStatusByJourney,
              [journeyId]: evalRes.status,
            },
          };
        }),

      deleteJourney: (journeyId) =>
        set((state) => {
          const remaining = state.journeys.filter((j) => j.id !== journeyId);
          const nextActive =
            state.activeJourneyId === journeyId
              ? remaining[0]?.id ?? null
              : state.activeJourneyId;
          return {
            journeys: remaining,
            activeJourneyId: nextActive,
            alerts: state.alerts.filter((a) => a.journeyId !== journeyId),
          };
        }),

      updateDelaysAndBuffers: (journeyId, patch) =>
        set((state) => {
          const prevStatus = state.lastKnownStatusByJourney[journeyId];
          const nowIso = new Date().toISOString();
          const ageIso =
            patch.dataAgeMinutes !== undefined
              ? new Date(Date.now() - Math.max(0, patch.dataAgeMinutes) * 60000).toISOString()
              : nowIso;

          const nextJourneys = state.journeys.map((j) => {
            if (j.id !== journeyId) return j;
            const prevKnown =
              evaluateConnection(j).status !== 'UNCERTAIN'
                ? (evaluateConnection(j).status as Exclude<ConnectionStatus, 'UNCERTAIN'>)
                : j.lastKnownStatus;

            const delayA =
              patch.delayA !== undefined ? patch.delayA : j.trainA.expectedDelayMinutes;
            const delayB =
              patch.delayB !== undefined ? patch.delayB : j.trainB.expectedDelayMinutes;
            const nextPlatformA = patch.platformA ?? j.trainA.platform;
            const nextProfile = patch.transferProfile ?? j.transferProfile;
            const nextTransferMins =
              patch.transferMinutes ??
              (patch.transferProfile && patch.transferProfile !== 'custom'
                ? TRANSFER_PROFILE_MINUTES[patch.transferProfile]
                : j.transferMinutes);

            const isUnavailable = Boolean(patch.dataUnavailable || patch.apiError);

            const candidate: ConnectionJourney = {
              ...j,
              trainA: {
                ...j.trainA,
                expectedDelayMinutes:
                  delayA === null || delayA === undefined ? delayA : Math.max(0, delayA),
                lastUpdated:
                  patch.lastUpdatedA !== undefined
                    ? patch.lastUpdatedA
                    : patch.dataAgeMinutes !== undefined
                      ? ageIso
                      : nowIso,
                runningStatus: isUnavailable
                  ? ('UNAVAILABLE' as const)
                  : (delayA ?? 0) > 0
                    ? ('DELAYED' as const)
                    : ('ON_TIME' as const),
                previousPlatform:
                  patch.platformA && patch.platformA !== j.trainA.platform
                    ? j.trainA.platform
                    : j.trainA.previousPlatform,
                platform: nextPlatformA,
                coachPosition: patch.coachA ?? j.trainA.coachPosition,
              },
              trainB: {
                ...j.trainB,
                expectedDelayMinutes:
                  delayB === null || delayB === undefined ? delayB : Math.max(0, delayB),
                lastUpdated:
                  patch.lastUpdatedB !== undefined
                    ? patch.lastUpdatedB
                    : patch.dataAgeMinutes !== undefined
                      ? ageIso
                      : nowIso,
                runningStatus: isUnavailable
                  ? ('UNAVAILABLE' as const)
                  : (delayB ?? 0) > 0
                    ? ('DELAYED' as const)
                    : ('ON_TIME' as const),
                platform: patch.platformB ?? j.trainB.platform,
                coachPosition: patch.coachB ?? j.trainB.coachPosition,
              },
              transferProfile: nextProfile,
              transferMinutes: nextTransferMins,
              platformWalkMinutes: patch.platformWalkMinutes ?? j.platformWalkMinutes,
              footbridgeMinutes: patch.footbridgeMinutes ?? j.footbridgeMinutes,
              winterBufferMinutes: patch.winterBufferMinutes ?? j.winterBufferMinutes,
              winterBufferEnabled: patch.winterBufferEnabled ?? j.winterBufferEnabled,
              safetyMarginMinutes: patch.safetyMarginMinutes ?? j.safetyMarginMinutes,
              lastUpdatedMinutesAgo: patch.dataAgeMinutes ?? 0,
              dataUnavailable: patch.dataUnavailable ?? false,
              apiError: patch.apiError !== undefined ? patch.apiError : null,
              lastKnownStatus: prevKnown,
              dataSource: patch.dataSource ?? 'USER_REPORTED',
              lastUpdatedAtIso: ageIso,
            };

            const nextEval = evaluateConnection(candidate);
            return {
              ...candidate,
              lastKnownStatus:
                nextEval.status !== 'UNCERTAIN' ? nextEval.status : prevKnown,
            };
          });
          const updated = nextJourneys.find((j) => j.id === journeyId);
          if (!updated) return { journeys: nextJourneys };
          const evalRes = evaluateConnection(updated);
          const alert = buildAlertFromEvaluation(
            updated,
            state.alerts,
            state.settings.language,
            prevStatus
          );
          publishPublicPickupSnapshot(updated);
          return {
            journeys: nextJourneys,
            alerts: alert ? [alert, ...state.alerts].slice(0, 50) : state.alerts,
            lastKnownStatusByJourney: {
              ...state.lastKnownStatusByJourney,
              [journeyId]: evalRes.status,
            },
          };
        }),

      markAlertRead: (alertId) =>
        set((state) => ({
          alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
        })),

      markAllAlertsRead: () =>
        set((state) => ({
          alerts: state.alerts.map((a) => ({ ...a, read: true })),
        })),

      receiveAlert: (alert) =>
        set((state) => {
          const prevStatus = state.lastKnownStatusByJourney[alert.journeyId];
          if (
            !shouldEmitStatusChangeAlert(
              alert.journeyId,
              alert.status,
              state.alerts,
              prevStatus
            )
          ) {
            return state;
          }
          return {
            alerts: [alert, ...state.alerts].slice(0, 50),
            lastKnownStatusByJourney: {
              ...state.lastKnownStatusByJourney,
              [alert.journeyId]: alert.status,
            },
          };
        }),

      clearAlerts: () => set({ alerts: [], lastKnownStatusByJourney: {} }),

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      clearAllLocalData: () =>
        set({
          journeys: [],
          activeJourneyId: null,
          alerts: [],
          settings: DEFAULT_SETTINGS,
          lastKnownStatusByJourney: {},
        }),
    }),
    {
      name: 'fog_mode_2d_v1',
      partialize: (state) => ({
        journeys: state.journeys,
        activeJourneyId: state.activeJourneyId,
        alerts: state.alerts,
        settings: state.settings,
        lastKnownStatusByJourney: state.lastKnownStatusByJourney,
      }),
    }
  )
);
