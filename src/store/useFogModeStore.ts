import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AlertItem,
  AppSettings,
  ConnectionJourney,
  ConnectionStatus,
  Language,
} from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

interface FogModeStore {
  journeys: ConnectionJourney[];
  activeJourneyId: string | null;
  alerts: AlertItem[];
  settings: AppSettings;
  lastKnownStatusByJourney: Record<string, ConnectionStatus>;

  setLanguage: (lang: Language) => void;
  setActiveJourney: (journeyId: string) => void;
  addJourney: (journey: ConnectionJourney) => void;
  updateJourney: (journeyId: string, patch: Partial<ConnectionJourney>) => void;
  deleteJourney: (journeyId: string) => void;
  updateDelaysAndBuffers: (
    journeyId: string,
    patch: {
      delayA?: number;
      delayB?: number;
      platformA?: string;
      platformB?: string;
      coachA?: string;
      coachB?: string;
      platformWalkMinutes?: number;
      footbridgeMinutes?: number;
      winterBufferMinutes?: number;
      safetyMarginMinutes?: number;
      dataAgeMinutes?: number;
      dataUnavailable?: boolean;
      dataSource?: ConnectionJourney['dataSource'];
    }
  ) => void;
  markAlertRead: (alertId: string) => void;
  markAllAlertsRead: () => void;
  clearAlerts: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  clearAllLocalData: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  defaultTransferProfile: 'normal',
  defaultWinterBufferMinutes: 15,
  defaultSafetyMarginMinutes: 5,
  defaultPlatformWalkMinutes: 5,
  defaultFootbridgeMinutes: 5,
  inAppAlerts: true,
  emailAlerts: false,
  emailAddress: '',
};

function buildAlertFromEvaluation(
  journey: ConnectionJourney,
  prevStatus?: ConnectionStatus
): AlertItem | null {
  if (!journey.inAppAlerts) return null;
  const evalRes = evaluateConnection(journey);
  if (prevStatus && prevStatus === evalRes.status) return null;

  const statusText =
    evalRes.status === 'SAFE'
      ? 'Connection is Safe'
      : evalRes.status === 'RISKY'
        ? 'Connection at Risk'
        : evalRes.status === 'MISSED'
          ? 'Connection Likely Missed'
          : 'Connection Status Uncertain';

  const reason =
    evalRes.status === 'UNCERTAIN'
      ? 'Required train telemetry is unavailable or older than 15 minutes.'
      : `Train A (${journey.trainA.trainNumberOrName}) expected at ${evalRes.predictedArrivalA}, Train B departs at ${evalRes.expectedDepartureB}. Available slack: ${evalRes.availableSlackMinutes} mins.`;

  const nextAction =
    evalRes.status === 'SAFE'
      ? 'Continue normal monitoring; share Pickup Mode link if needed.'
      : evalRes.status === 'RISKY'
        ? 'Prepare luggage early and preview Plan B alternatives.'
        : evalRes.status === 'MISSED'
          ? 'Open Plan B or Escape Plan immediately and review Refund Assistant.'
          : 'Verify official railway announcement at the junction.';

  return {
    id: `alert-${journey.id}-${Date.now()}`,
    journeyId: journey.id,
    trainLabel: `${journey.trainA.trainNumberOrName} → ${journey.trainB.trainNumberOrName}`,
    status: evalRes.status,
    slackMinutes: evalRes.availableSlackMinutes,
    delayMinutes: journey.trainA.expectedDelayMinutes,
    title: `${journey.connectingStation}: ${statusText}`,
    reason,
    nextAction,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
    read: false,
  };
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

      addJourney: (journey) =>
        set((state) => {
          const evalRes = evaluateConnection(journey);
          const initialAlert = buildAlertFromEvaluation(journey);
          return {
            journeys: [journey, ...state.journeys],
            activeJourneyId: journey.id,
            alerts: initialAlert ? [initialAlert, ...state.alerts].slice(0, 50) : state.alerts,
            lastKnownStatusByJourney: {
              ...state.lastKnownStatusByJourney,
              [journey.id]: evalRes.status,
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
          const alert = buildAlertFromEvaluation(updated, prevStatus);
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
          const nextJourneys = state.journeys.map((j) => {
            if (j.id !== journeyId) return j;
            const delayA = patch.delayA ?? j.trainA.expectedDelayMinutes;
            const delayB = patch.delayB ?? j.trainB.expectedDelayMinutes;
            const nextPlatformA = patch.platformA ?? j.trainA.platform;
            return {
              ...j,
              trainA: {
                ...j.trainA,
                expectedDelayMinutes: Math.max(0, delayA),
                runningStatus: delayA > 0 ? ('DELAYED' as const) : ('ON_TIME' as const),
                previousPlatform:
                  patch.platformA && patch.platformA !== j.trainA.platform
                    ? j.trainA.platform
                    : j.trainA.previousPlatform,
                platform: nextPlatformA,
                coachPosition: patch.coachA ?? j.trainA.coachPosition,
              },
              trainB: {
                ...j.trainB,
                expectedDelayMinutes: Math.max(0, delayB),
                runningStatus: delayB > 0 ? ('DELAYED' as const) : ('ON_TIME' as const),
                platform: patch.platformB ?? j.trainB.platform,
                coachPosition: patch.coachB ?? j.trainB.coachPosition,
              },
              platformWalkMinutes: patch.platformWalkMinutes ?? j.platformWalkMinutes,
              footbridgeMinutes: patch.footbridgeMinutes ?? j.footbridgeMinutes,
              winterBufferMinutes: patch.winterBufferMinutes ?? j.winterBufferMinutes,
              safetyMarginMinutes: patch.safetyMarginMinutes ?? j.safetyMarginMinutes,
              lastUpdatedMinutesAgo: patch.dataAgeMinutes ?? 0,
              dataUnavailable: patch.dataUnavailable ?? false,
              dataSource: patch.dataSource ?? 'USER_REPORTED',
              lastUpdatedAtIso: new Date().toISOString(),
            };
          });
          const updated = nextJourneys.find((j) => j.id === journeyId);
          if (!updated) return { journeys: nextJourneys };
          const evalRes = evaluateConnection(updated);
          const alert = buildAlertFromEvaluation(updated, prevStatus);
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

      clearAlerts: () => set({ alerts: [] }),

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
