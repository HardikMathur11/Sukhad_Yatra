import { formatBilingualExplanation } from '../i18n/translations';
import {
  AlertItem,
  ConnectionEvaluation,
  ConnectionJourney,
  ConnectionStatus,
  Language,
} from '../types/fogMode';

export function formatLatestTrainUpdateTime(
  journey: ConnectionJourney,
  evaluation: ConnectionEvaluation
): string {
  const candidateIso =
    journey.trainA.lastUpdated ?? journey.trainB.lastUpdated ?? journey.lastUpdatedAtIso;
  if (!candidateIso) return evaluation.dataAgeLabel;
  const parsed = Date.parse(candidateIso);
  if (Number.isNaN(parsed)) return evaluation.dataAgeLabel;
  const clock = new Date(parsed).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${clock} (${evaluation.dataAgeLabel})`;
}

/**
 * Prevents duplicate alerts when the connection remains in the exact same state.
 */
export function shouldEmitStatusChangeAlert(
  journeyId: string,
  nextStatus: ConnectionStatus,
  existingAlerts: AlertItem[],
  prevStatus?: ConnectionStatus
): boolean {
  if (prevStatus && prevStatus === nextStatus) {
    return false;
  }
  const latestForJourney = existingAlerts.find((a) => a.journeyId === journeyId);
  if (latestForJourney && latestForJourney.status === nextStatus) {
    return false;
  }
  return true;
}

export function buildSmartAlert(
  journey: ConnectionJourney,
  evaluation: ConnectionEvaluation,
  options?: {
    prevStatus?: ConnectionStatus;
    lang?: Language;
    source?: 'MOCK_LOCAL' | 'BACKEND_STREAM';
  }
): AlertItem {
  const lang = options?.lang ?? 'en';
  const source = options?.source ?? 'MOCK_LOCAL';
  const trainANum = journey.trainA.trainNumber || journey.trainA.trainNumberOrName;
  const delayA = journey.trainA.expectedDelayMinutes ?? 0;
  const transferNeeded = evaluation.requiredTransferTotalMinutes;
  const slack = evaluation.availableSlackMinutes;
  const deadline = evaluation.decisionDeadline;
  const station = journey.connectingStation;
  const latestTrainUpdateTime = formatLatestTrainUpdateTime(journey, evaluation);
  const bilingual = formatBilingualExplanation(lang, evaluation, journey);

  let reason: string;
  if (evaluation.status === 'UNCERTAIN') {
    reason = `${bilingual.detail} (${evaluation.reason})`;
  } else if (lang === 'hi') {
    reason = bilingual.detail;
  } else {
    const remainingText =
      slack >= 0
        ? `You have ${slack} minutes remaining.`
        : `You are short by ${Math.abs(slack)} minutes.`;
    reason = `Train ${trainANum} is ${delayA} minutes late. You need ${transferNeeded} minutes to change platforms. ${remainingText} Your connection is ${evaluation.status}. Train A must reach ${station} by ${deadline}.`;
  }

  return {
    id: `alert-${journey.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    journeyId: journey.id,
    trainLabel: `${journey.trainA.trainNumberOrName} → ${journey.trainB.trainNumberOrName}`,
    status: evaluation.status,
    previousStatus: options?.prevStatus,
    slackMinutes: evaluation.availableSlackMinutes,
    delayMinutes: delayA,
    title: `${station}: ${bilingual.headline}`,
    reason,
    nextAction: bilingual.nextAction,
    decisionDeadline: deadline,
    latestTrainUpdateTime,
    source,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAtMs: Date.now(),
    read: false,
  };
}

/**
 * Backend-ready alert stream subscription adapter.
 * When a real backend SSE/WebSocket endpoint is connected (e.g. /api/alerts/stream),
 * pass its URL here and incoming payloads will route into useFogModeStore.receiveAlert().
 */
export function subscribeToBackendAlerts(
  onAlert: (alert: AlertItem) => void,
  streamUrl?: string
): () => void {
  if (!streamUrl || typeof EventSource === 'undefined') {
    return () => {};
  }

  const eventSource = new EventSource(streamUrl);
  eventSource.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data) as AlertItem;
      if (parsed && parsed.journeyId && parsed.status) {
        onAlert({ ...parsed, source: 'BACKEND_STREAM' });
      }
    } catch {
      // Ignore malformed stream frame
    }
  };

  return () => {
    eventSource.close();
  };
}
