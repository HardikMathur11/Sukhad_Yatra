import { SageMakerRuntimeClient, InvokeEndpointCommand } from '@aws-sdk/client-sagemaker-runtime';
import { dbGet, dbQueryByPk, TABLES } from '../shared/dynamoClient';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

const sagemaker = new SageMakerRuntimeClient({
  region: process.env.AWS_REGION || 'ap-south-1',
});

export async function handler(event: ApiGatewayEvent) {
  const tripId = event.pathParameters?.id;
  if (!tripId) {
    return jsonResponse(400, { error: 'Missing trip id' });
  }

  const trip = await dbGet<Record<string, any>>(TABLES.TRIPS, { trip_id: tripId });
  if (!trip) {
    return jsonResponse(404, { error: 'Trip not found' });
  }

  const endpointName = process.env.SAGEMAKER_ENDPOINT_NAME;
  const history = await dbQueryByPk<Record<string, any>>(
    TABLES.DELAY_HISTORY,
    'train_no',
    trip.trainA
  );

  const avgHistoryDelay =
    history.length > 0
      ? Math.round(
          history.reduce((sum, h) => sum + Number(h.delay_min || 0), 0) / history.length
        )
      : 22;

  const month = new Date(trip.date).getMonth();
  const isWinter = [11, 0, 1].includes(month);
  let predictedDelayMin = isWinter ? Math.round(avgHistoryDelay * 1.25) : avgHistoryDelay;
  let modelSource = 'DELAY_HISTORY_BASELINE';

  if (endpointName) {
    try {
      const payload = JSON.stringify({
        instances: [
          {
            train_no: trip.trainA,
            station: trip.station,
            month: month + 1,
            is_winter: isWinter ? 1 : 0,
            avg_history_delay: avgHistoryDelay,
          },
        ],
      });
      const res = await sagemaker.send(
        new InvokeEndpointCommand({
          EndpointName: endpointName,
          ContentType: 'application/json',
          Body: new TextEncoder().encode(payload),
        })
      );
      if (res.Body) {
        const parsed: any = JSON.parse(new TextDecoder().decode(res.Body));
        const pred = Number(parsed?.predictions?.[0] ?? parsed?.predicted_delay_min);
        if (Number.isFinite(pred)) {
          predictedDelayMin = Math.max(0, Math.round(pred));
          modelSource = `SAGEMAKER:${endpointName}`;
        }
      }
    } catch {
      // Fall back to DelayHistory baseline if endpoint is unavailable
    }
  }

  return jsonResponse(200, {
    trip_id: tripId,
    train_number: trip.trainA,
    station: trip.station,
    predicted_delay_min: predictedDelayMin,
    confidence: history.length >= 5 ? 'HIGH' : 'BASELINE',
    model_source: modelSource,
    samples_used: history.length,
  });
}
