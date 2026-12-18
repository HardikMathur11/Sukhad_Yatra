import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { dbPut, dbScan, TABLES } from '../shared/dynamoClient';
import {
  evaluateConnectionState,
  formatMinutesToHHMM,
  shouldSendAlert,
} from '../shared/connectionLogic';
import { fetchTrainStatus } from '../shared/railRadarAdapter';

const sns = new SNSClient({ region: process.env.AWS_REGION || 'ap-south-1' });

export async function handler() {
  const trips = await dbScan<Record<string, any>>(TABLES.TRIPS);
  const nowMs = Date.now();
  const results: Array<{ trip_id: string; state: string; alerted: boolean }> = [];

  for (const trip of trips) {
    if (trip.muted) continue;
    const statusA = await fetchTrainStatus(trip.trainA, trip.date, trip.simulation_scenario || trip.trip_id);
    const statusB = await fetchTrainStatus(trip.trainB, trip.date);

    const evalRes = evaluateConnectionState({
      aArrMin: Number(trip.aArrMin ?? 450),
      aDelayMin: statusA.delayMinutes,
      bDepMin: Number(trip.bDepMin ?? 505),
      bDelayMin: statusB.delayMinutes,
      transferMin: Number(trip.transfer_min ?? 15),
      safeMarginMin: Number(trip.safe_margin ?? 20),
      lastUpdatedIso: statusA.lastUpdatedIso,
      lastKnownState: trip.state,
      prevDelayMin: trip.prev_delay_a,
      nowMs,
    });

    const sendAlert = shouldSendAlert(
      trip.last_alerted_state,
      evalRes.state,
      trip.last_alert_time_ms,
      nowMs
    );

    if (sendAlert) {
      const deadlineStr = formatMinutesToHHMM(evalRes.decisionDeadlineMin);
      const messageEn = `Fog Mode: ${evalRes.state}${evalRes.tight ? ' (TIGHT)' : ''}. ${evalRes.reason} Decision deadline: ${deadlineStr}.`;
      const messageHi = `फॉग मोड अलर्ट (${evalRes.state}): ट्रेन ${trip.trainA} में ${statusA.delayMinutes} मिनट की देरी है। निर्णय समय-सीमा: ${deadlineStr}।`;
      const message = `${messageEn}\n${messageHi}`;

      if (process.env.ALERTS_TOPIC_ARN) {
        try {
          await sns.send(
            new PublishCommand({
              TopicArn: process.env.ALERTS_TOPIC_ARN,
              Subject: `Fog Mode Alert: ${evalRes.state} (${trip.trainA} -> ${trip.trainB})`,
              Message: message,
            })
          );
        } catch {
          // Local dev without SNS topic
        }
      }

      await dbPut(
        TABLES.ALERT_LOG,
        {
          trip_id: trip.trip_id,
          timestamp: new Date(nowMs).toISOString(),
          state: evalRes.state,
          message,
          message_hi: messageHi,
          read: false,
          channel: trip.email ? 'SNS_EMAIL' : 'IN_APP',
          ttl: Math.floor(nowMs / 1000) + 86400 * 7,
        },
        ['trip_id', 'timestamp']
      );
    }

    await dbPut(
      TABLES.DELAY_HISTORY,
      {
        train_no: trip.trainA,
        date_stn: `${trip.date}#${trip.station}`,
        delay_min: statusA.delayMinutes,
        weather_flag: [11, 0, 1].includes(new Date(trip.date).getMonth()) ? 'WINTER_FOG' : 'NORMAL',
        recorded_at: new Date(nowMs).toISOString(),
      },
      ['train_no', 'date_stn']
    );

    await dbPut(
      TABLES.TRIPS,
      {
        ...trip,
        state: evalRes.state,
        prev_delay_a: statusA.delayMinutes,
        last_alerted_state: sendAlert ? evalRes.state : trip.last_alerted_state,
        last_alert_time_ms: sendAlert ? nowMs : trip.last_alert_time_ms,
      },
      ['trip_id']
    );

    results.push({ trip_id: trip.trip_id, state: evalRes.state, alerted: sendAlert });
  }

  return { polled: results.length, results };
}
