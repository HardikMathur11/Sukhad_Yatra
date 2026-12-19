import {
  fogApiClient,
  RailSewakChatMessagePayload,
  RailSewakJourneyContextPayload,
  RailSewakResponse,
} from './fogApiClient';
import { ConnectionJourney } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

export interface RailSewakAvailability {
  available: boolean;
  reason?: string;
}

export function buildRailSewakContext(
  journeys: ConnectionJourney[],
  activeJourneyId: string | null,
  currentRoute: string
): RailSewakJourneyContextPayload {
  const active =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  if (!active) {
    return {
      activeJourney: null,
      totalJourneysCount: journeys.length,
      currentRoute,
    };
  }

  const evalRes = evaluateConnection(active);

  return {
    activeJourney: {
      id: active.id,
      label: active.label,
      journeyDate: active.journeyDate,
      connectingStation: active.connectingStation,
      dataSource: active.dataSource,
      ticketRelationship: active.ticketRelationship,
      transferProfile: active.transferProfile,
      transferMinutes: active.transferMinutes,
      winterBufferMinutes: active.winterBufferMinutes,
      safetyMarginMinutes: active.safetyMarginMinutes,
      platformWalkMinutes: active.platformWalkMinutes,
      footbridgeMinutes: active.footbridgeMinutes,
      trainA: {
        label: active.trainA.trainNumberOrName,
        fromStation: active.trainA.fromStation,
        toStation: active.trainA.toStation,
        scheduledArrival: active.trainA.scheduledTime,
        expectedDelayMinutes: active.trainA.expectedDelayMinutes,
        platform: active.trainA.platform,
        runningStatus: active.trainA.runningStatus,
        lastUpdated: active.trainA.lastUpdated,
      },
      trainB: {
        label: active.trainB.trainNumberOrName,
        fromStation: active.trainB.fromStation,
        toStation: active.trainB.toStation,
        scheduledDeparture: active.trainB.scheduledTime,
        expectedDelayMinutes: active.trainB.expectedDelayMinutes,
        platform: active.trainB.platform,
        runningStatus: active.trainB.runningStatus,
        lastUpdated: active.trainB.lastUpdated,
      },
      evaluation: {
        status: evalRes.status,
        lastKnownStatus: evalRes.lastKnownStatus,
        freshnessState: evalRes.freshnessState,
        predictedArrivalA: evalRes.predictedArrivalA,
        expectedDepartureB: evalRes.expectedDepartureB,
        decisionDeadline: evalRes.decisionDeadline,
        requiredTransferTotalMinutes: evalRes.requiredTransferTotalMinutes,
        availableSlackMinutes: evalRes.availableSlackMinutes,
        dataAgeLabel: evalRes.dataAgeLabel,
        reason: evalRes.reason,
      },
    },
    savedJourneysSummary: journeys.slice(0, 6).map((j) => {
      const ev = evaluateConnection(j);
      return {
        id: j.id,
        label: j.label,
        connectingStation: j.connectingStation,
        status: ev.status,
        availableSlackMinutes: ev.availableSlackMinutes,
      };
    }),
    totalJourneysCount: journeys.length,
    currentRoute,
  };
}

export async function checkRailSewakAvailability(): Promise<RailSewakAvailability> {
  try {
    const health = await fogApiClient.health();
    if (health.aiConfigured === false) {
      return {
        available: false,
        reason:
          'Server Amazon SageMaker AI credentials (SAGEMAKER_ENDPOINT_NAME or SAGEMAKER_API_KEY) are not configured yet. Configure them in your backend environment to enable Rail Sewak.',
      };
    }
    return { available: true };
  } catch {
    return {
      available: false,
      reason:
        'Could not reach the Sukhad Yatra backend API. Start the backend server to chat with Rail Sewak.',
    };
  }
}

export async function sendRailSewakMessage(params: {
  messages: RailSewakChatMessagePayload[];
  journeys: ConnectionJourney[];
  activeJourneyId: string | null;
  currentRoute: string;
  lang: string;
}): Promise<RailSewakResponse> {
  const context = buildRailSewakContext(
    params.journeys,
    params.activeJourneyId,
    params.currentRoute
  );

  // Enrich with real Plan B & Escape Plan data from backend when connection is RISKY or MISSED
  if (
    context.activeJourney &&
    (context.activeJourney.evaluation.status === 'RISKY' ||
      context.activeJourney.evaluation.status === 'MISSED')
  ) {
    const [planBRes, escapeRes] = await Promise.allSettled([
      fogApiClient.getPlanB(context.activeJourney.id),
      fogApiClient.getEscapePlan(context.activeJourney.id),
    ]);

    if (planBRes.status === 'fulfilled' && Array.isArray(planBRes.value?.alternatives)) {
      const alts = planBRes.value.alternatives;
      context.planBCount = alts.length;
      const mapped = alts.slice(0, 3).map((item: any) => ({
        trainNumber: String(item.train_number || ''),
        trainName: String(item.name || ''),
        departureTime: String(item.scheduled_dep || ''),
        arrivalTime: String(item.scheduled_arr || ''),
        waitingMinutes: Number(item.waiting_minutes ?? 0),
        expectedDelayMinutes: Number(item.delay_minutes ?? 0),
        suitabilityLabel: item.suitability_label ? String(item.suitability_label) : undefined,
      }));
      context.planBAlternatives = mapped;
      if (mapped[0]) {
        context.topPlanB = mapped[0];
      }
    }

    if (escapeRes.status === 'fulfilled' && Array.isArray(escapeRes.value?.options)) {
      context.escapeSummary = {
        recommendedMode: escapeRes.value.recommended_mode
          ? String(escapeRes.value.recommended_mode)
          : undefined,
        distanceKm:
          typeof escapeRes.value.distance_km === 'number' ? escapeRes.value.distance_km : null,
        options: escapeRes.value.options.slice(0, 3).map((opt: any) => ({
          label: String(opt.label || ''),
          category: String(opt.category || ''),
          durationMinutes: Number(opt.duration_minutes ?? 0),
          estimatedFareRange: String(opt.estimated_fare_range || ''),
        })),
      };
    }
  }

  return fogApiClient.askRailSewak({
    messages: params.messages,
    context,
    lang: params.lang,
  });
}
