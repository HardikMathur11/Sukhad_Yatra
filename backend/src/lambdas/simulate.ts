import { dbGet, dbPut, TABLES } from '../shared/dynamoClient';
import { setSimulationScenario, SimulationScenario } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const VALID_SCENARIOS: SimulationScenario[] = [
  'ON_TIME',
  'STEADY_DELAY',
  'RISKY_30',
  'MISSED_55',
  'DATA_GAP',
  'SUDDEN_JUMP',
];

export async function handler(event: ApiGatewayEvent) {
  const body = parseBody(event);
  const tripId = String(body.trip_id || '').trim();
  const scenario = String(body.scenario || 'RISKY_30').toUpperCase() as SimulationScenario;

  if (!tripId) {
    return jsonResponse(400, { error: 'trip_id is required' });
  }
  if (!VALID_SCENARIOS.includes(scenario)) {
    return jsonResponse(400, { error: `Invalid scenario. Valid: ${VALID_SCENARIOS.join(', ')}` });
  }

  setSimulationScenario(tripId, scenario);

  // Persist simulation scenario in DynamoDB so separate Lambdas / restarts see it
  const trip = await dbGet<Record<string, any>>(TABLES.TRIPS, { trip_id: tripId });
  if (trip) {
    await dbPut(
      TABLES.TRIPS,
      { ...trip, simulation_scenario: scenario },
      ['trip_id']
    );
  }

  return jsonResponse(200, {
    trip_id: tripId,
    scenario,
    status: 'SIMULATION_ACTIVE',
  });
}
