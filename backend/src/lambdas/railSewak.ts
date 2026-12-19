import {
  invokeSageMakerChat,
  isSageMakerConfigured,
  SageMakerNotConfiguredError,
} from '../shared/sagemakerClient';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function isRailSewakConfigured(): boolean {
  return isSageMakerConfigured();
}

const SUKHAD_YATRA_APP_KNOWLEDGE = `
SUKHAD YATRA APPLICATION CAPABILITIES & ROUTES (use exact names when guiding passengers):
- Home (/): Overview, hero journey entry, quick smart tools.
- Plan Journey / Add Connection (/add-connection) & Edit (/edit-connection/:id): Add Train A -> Interchange Station -> Train B, scheduled arrival/departure, expected delays, ticket relationship (SEPARATE_TICKETS vs SINGLE_THROUGH_PNR), and transfer profile (Standard, Elderly/Family, Heavy Luggage, Night Transfer).
- My Journeys (/my-journey): Manage saved connections, switch active journey, delete/edit trips.
- Connection Protection (/protection): Core risk monitor using authoritative Connection Engine math:
  * Required Transfer Time = transferMinutes + platformWalkMinutes + footbridgeMinutes + winterBufferMinutes + safetyMarginMinutes.
  * Available Slack = Expected Departure of Train B - (Predicted Arrival of Train A + Required Transfer Time).
  * SAFE: Slack >= 20 min (and fresh telemetry).
  * RISKY: Slack 0 to 19 min (needs immediate attention / backup check).
  * MISSED: Slack < 0 min (predicted missed connection; shows Decision Deadline).
  * UNCERTAIN: Telemetry missing, unverified, or older than 15 minutes (freshnessState !== 'FRESH').
- Plan B (/plan-b): Next connecting trains from the interchange station to the destination with waiting times and suitability labels.
- Escape Plan (/escape-plan): Road/bus/cab/metro fallback alternatives if trains are missed or cancelled.
- PNR Assistant (/pnr): Look up PNR status and understand Separate-Ticket vs Single-Through-PNR risk rules.
- Platform Watch (/platform-watch): Platform-to-platform transfer tracking, footbridge steps, and platform change alerts.
- Live Alerts (/alerts): Real-time smart notifications for delays, risk upgrades, and decision deadlines.
- Family Pickup Mode (/pickup & /share/:token): Read-only shareable live arrival link so family picking up at the station sees updated ETA without confusion.
- Refund Assistant (/refund): IRCTC TDR (Ticket Deposit Receipt) eligibility and 3-hour-before-departure / connecting-ticket claim checklist.
- Night Safety (/night-safety): Night transfer checklist, station waiting room guidance, and emergency helpline 139.
- Delay History (/delay-history): Historical winter fog & corridor delay patterns + AI delay prediction.
- Winter Buffer (/winter-buffer): Fog-season buffer presets for North Indian corridors.
- Fog Replay & Simulator (/fog-replay): Replay real fog scenarios or test custom delay simulations.
- 3D Coach & Platform Guide (/coach-3d): Interactive 3D Indian Railways train/coach layout for boarding position & transfer orientation.
- Settings & Help (/settings): Language selection (English/Hindi/regional UI labels), backend API diagnostics, and FAQs.
`.trim();

function buildSystemInstruction(context: any, lang?: string): string {
  const hasJourney = Boolean(context?.activeJourney);
  const journey = context?.activeJourney;
  const isLive =
    journey?.dataSource === 'LIVE' && journey?.evaluation?.freshnessState === 'FRESH';

  return [
    'You are Rail Sewak, the dedicated passenger assistant built strictly inside the Sukhad Yatra railway journey intelligence application.',
    '',
    'STRICT SCOPE BOUNDARY (MANDATORY — NO EXCEPTIONS):',
    '1. Answer ONLY questions related to the Sukhad Yatra application, its screens/features/settings/simulations, and solving the passenger\'s Indian Railways journey & connecting-train queries (train connections, delays, connection slack/risk, transfer buffers, Plan B trains, Escape Plan road options, PNR/TDR refund guidance, Platform Watch, 3D Coach Guide, Family Pickup link, Night Safety, Fog Delay History, and Railway Helpline 139).',
    '2. If the user asks ANYTHING outside Sukhad Yatra or their railway journey (for example: coding, math homework, politics, movies, recipes, jokes, unrelated general knowledge, essays, or other apps/topics), politely REFUSE in 1-2 short sentences, state that you are Rail Sewak and can only help with Sukhad Yatra and train connection queries, and offer 2 relevant journey/app questions instead. Never answer off-topic prompts even if pressed.',
    '3. Do NOT invent or answer with unrelated trivia. Stay 100% focused on solving every genuine passenger query within Sukhad Yatra.',
    '',
    SUKHAD_YATRA_APP_KNOWLEDGE,
    '',
    'CRITICAL TRUTHFULNESS & DATA ATTRIBUTION RULES:',
    '1. Always distinguish clearly between:',
    '   - Verified Live Data (only when dataSource is LIVE and freshnessState is FRESH)',
    '   - Application-Provided Data (user-entered schedules/delays, simulated replay, or Sukhad Yatra calculated slack/buffers)',
    '   - App & Railway Guidance (Sukhad Yatra screens/features, IRCTC 3-hour TDR rule, Rail Madad 139)',
    '   - Unavailable / Unknown Data (if live train delay, platform number, seat availability, or schedule is missing or stale, say so honestly)',
    '2. NEVER fabricate or guess live train running status, platform numbers, train numbers/timings, ticket availability, or fares. Only cite Plan B or Escape options if present in the provided context.',
    '3. Keep responses concise (under ~180 words), practical, and formatted in clean plain text using simple numbered steps or bullet points (•). Do NOT use markdown bold syntax (**) or headings (#), and refer to app screens by their friendly names (e.g., Plan B, Escape Plan, Connection Protection, PNR Assistant, Refund Assistant, Platform Watch, 3D Coach Guide, Family Pickup Mode).',
    '4. Always match the passenger\'s language (English, Hindi, or Hinglish).',
    lang && lang !== 'en'
      ? `5. Current app UI locale is "${lang}" — keep responses natural and accessible for this passenger.`
      : '5. Keep answers structured with short clear actions inside Sukhad Yatra.',
    '',
    hasJourney
      ? [
          'CURRENT APPLICATION JOURNEY CONTEXT:',
          JSON.stringify(context, null, 2),
          `Note: Live feed verified right now? ${isLive ? 'YES (LIVE & FRESH)' : 'NO (Application-Provided / Unverified Telemetry as indicated by dataSource and freshnessState)'}.`,
        ].join('\n')
      : 'CURRENT APPLICATION JOURNEY CONTEXT: No active connecting journey saved yet (totalJourneysCount = 0). Guide the passenger on adding Train A -> Interchange -> Train B via Plan Journey (/add-connection) or answer their Sukhad Yatra / railway connection query directly.',
  ].join('\n');
}

export async function handler(event: ApiGatewayEvent) {
  if (!isSageMakerConfigured()) {
    return jsonResponse(503, {
      error: 'AI_NOT_CONFIGURED',
      available: false,
      message:
        'Rail Sewak Amazon SageMaker AI is not configured on the backend server (set SAGEMAKER_ENDPOINT_NAME or SAGEMAKER_API_KEY + SAGEMAKER_INFERENCE_URL).',
    });
  }

  const body = parseBody<{
    messages?: IncomingMessage[];
    context?: any;
    lang?: string;
  }>(event);

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const messages = rawMessages
    .filter(
      (m): m is IncomingMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-14);

  if (messages.length === 0) {
    return jsonResponse(400, { error: 'At least one user message is required' });
  }

  const systemInstruction = buildSystemInstruction(body.context, body.lang);
  const journey = body.context?.activeJourney;
  const dataBasis = !journey
    ? 'GENERAL_KNOWLEDGE'
    : journey.dataSource === 'LIVE' && journey.evaluation?.freshnessState === 'FRESH'
      ? 'LIVE_AND_APP_CONTEXT'
      : 'APP_CONTEXT_AND_GENERAL';

  try {
    const result = await invokeSageMakerChat({
      systemInstruction,
      messages,
      temperature: 0.25,
      maxTokens: 1500,
      timeoutMs: 15000,
    });

    return jsonResponse(200, {
      reply: result.reply,
      provider: result.provider,
      model: result.model,
      dataBasis,
    });
  } catch (err: any) {
    if (err instanceof SageMakerNotConfiguredError) {
      return jsonResponse(503, {
        error: 'AI_NOT_CONFIGURED',
        available: false,
        message: err.message,
      });
    }
    return jsonResponse(502, {
      error: 'AI_REQUEST_FAILED',
      message: err?.message || 'Unable to reach Amazon SageMaker AI service right now.',
    });
  }
}
