import crypto from 'node:crypto';
import { SNSClient, SubscribeCommand } from '@aws-sdk/client-sns';
import { dbPut, TABLES } from '../shared/dynamoClient';
import { isWinterMonth } from '../shared/connectionLogic';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const sns = new SNSClient({ region: process.env.AWS_REGION || 'ap-south-1' });

export async function handler(event: ApiGatewayEvent) {
  const body = parseBody(event);
  const trainA = String(body.trainA || '').trim();
  const trainB = String(body.trainB || '').trim();
  const station = String(body.station || 'NDLS').trim();
  const dest = String(body.dest || 'CDG').trim();
  const date = String(body.date || new Date().toISOString().slice(0, 10));
  const transferMin = Number(body.transferMin ?? 15);
  const winterBuffer = body.winterBuffer ?? isWinterMonth(date);
  const safeMargin = Number(body.safeMargin ?? (winterBuffer ? 30 : 20));
  const email = body.email ? String(body.email).trim() : undefined;

  if (!trainA || !trainB) {
    return jsonResponse(400, { error: 'trainA and trainB are required.' });
  }

  const tripId = body.trip_id ? String(body.trip_id).trim() : `trip_${crypto.randomBytes(5).toString('hex')}`;
  const shareToken = body.share_token ? String(body.share_token).trim() : `share_${crypto.randomBytes(6).toString('hex')}`;

  const item = {
    trip_id: tripId,
    trainA,
    trainB,
    station,
    dest,
    date,
    aArrMin: Number(body.aArrMin ?? 450),
    bDepMin: Number(body.bDepMin ?? 505),
    transfer_min: transferMin,
    safe_margin: safeMargin,
    profile: String(body.profile || 'NORMAL'),
    ticket_type: String(body.ticketType || 'SEPARATE'),
    email,
    share_token: shareToken,
    state: 'SAFE',
    created_at: new Date().toISOString(),
  };

  await dbPut(TABLES.TRIPS, item, ['trip_id']);

  let snsSubscribed = false;
  if (email && process.env.ALERTS_TOPIC_ARN) {
    try {
      await sns.send(
        new SubscribeCommand({
          TopicArn: process.env.ALERTS_TOPIC_ARN,
          Protocol: 'email',
          Endpoint: email,
        })
      );
      snsSubscribed = true;
    } catch {
      // Ignore in local dev if SNS is not configured
    }
  }

  return jsonResponse(201, {
    trip_id: tripId,
    share_token: shareToken,
    share_url: `/share/${shareToken}`,
    sns_subscribed: snsSubscribed,
    trip: item,
  });
}
