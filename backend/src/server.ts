import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { handler as createTrip } from './lambdas/createTrip';
import { handler as getStatus } from './lambdas/getStatus';
import { handler as planB } from './lambdas/planB';
import { handler as escapePlan } from './lambdas/escapePlan';
import { handler as pnrLookup } from './lambdas/pnrLookup';
import { handler as shareView } from './lambdas/shareView';
import { handler as simulate } from './lambdas/simulate';
import { handler as pollTrains } from './lambdas/pollTrains';
import { handler as predictDelay } from './lambdas/predictDelay';
import { handler as getTrainInfo } from './lambdas/getTrainInfo';
import { handler as searchTrains } from './lambdas/searchTrains';
import { handler as railSewak, isRailSewakConfigured } from './lambdas/railSewak';
import { handler as tripFinder } from './lambdas/tripFinder';
import {
  deleteTripHandler,
  getAlertsHandler,
  getStationsHandler,
  markAlertReadHandler,
  patchTripHandler,
  seedDemoTripsHandler,
} from './lambdas/tripManagement';
import { ensureLocalTables } from './shared/dynamoClient';
import { ApiGatewayEvent, ApiGatewayResponse } from './lambdas/httpHelpers';

const app = express();
app.use(cors());
app.use(express.json());

function adaptLambda(
  fn: (event: ApiGatewayEvent) => Promise<ApiGatewayResponse>
) {
  return async (req: Request, res: Response) => {
    try {
      const event: ApiGatewayEvent = {
        body: req.body ? JSON.stringify(req.body) : null,
        pathParameters: req.params as Record<string, string>,
        queryStringParameters: req.query as Record<string, string>,
      };
      const result = await fn(event);
      res.status(result.statusCode).set(result.headers).send(result.body);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Internal server error' });
    }
  };
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'fog-mode-api',
    railradarConfigured: Boolean(process.env.RAILRADAR_API_KEY),
    aiConfigured: isRailSewakConfigured(),
    dynamoEndpoint: process.env.DYNAMODB_ENDPOINT || 'aws-default',
  });
});

function requireAdminKey(req: Request, res: Response): boolean {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) return true;
  if (req.header('x-admin-key') === expected) return true;
  res.status(401).json({ error: 'Invalid or missing x-admin-key' });
  return false;
}

app.get('/stations', adaptLambda(getStationsHandler));
app.post('/trips', adaptLambda(createTrip));
app.get('/trips/:id/status', adaptLambda(getStatus));
app.patch('/trips/:id', adaptLambda(patchTripHandler));
app.delete('/trips/:id', adaptLambda(deleteTripHandler));
app.get('/trips/:id/planb', adaptLambda(planB));
app.get('/trips/:id/escape', adaptLambda(escapePlan));
app.get('/trains/between/:from/:to', adaptLambda(searchTrains));
app.get('/trains/:trainNumber', adaptLambda(getTrainInfo));
app.post('/pnr', adaptLambda(pnrLookup));
app.post('/ai/rail-sewak', adaptLambda(railSewak));
app.post('/ai/find-trips', adaptLambda(tripFinder));
app.get('/share/:token', adaptLambda(shareView));
app.get('/alerts', adaptLambda(getAlertsHandler));
app.post('/alerts/:id/read', adaptLambda(markAlertReadHandler));
app.post('/admin/simulate', (req, res, next) => {
  if (!requireAdminKey(req, res)) return;
  next();
}, adaptLambda(simulate));
app.post('/admin/demo-trips', (req, res, next) => {
  if (!requireAdminKey(req, res)) return;
  next();
}, adaptLambda(seedDemoTripsHandler));
app.get('/trips/:id/predict', adaptLambda(predictDelay));
app.post('/admin/poll', async (req, res) => {
  if (!requireAdminKey(req, res)) return;
  const out = await pollTrains();
  res.json(out);
});

const port = Number(process.env.PORT || 4000);
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS || 180000); // 3 min default

app.listen(port, async () => {
  console.log(`Fog Mode API Gateway (local) listening on http://localhost:${port}`);
  const dynamoReady = await ensureLocalTables();
  console.log(
    dynamoReady
      ? '[DynamoDB] Connected to local DynamoDB and verified 6 tables.'
      : '[DynamoDB] Local DynamoDB not reachable on :8000; using in-memory fallback.'
  );
  setInterval(() => {
    pollTrains()
      .then((res) => {
        if (res.polled > 0) {
          console.log(`[EventBridge-Local] Polled ${res.polled} active trip(s)`);
        }
      })
      .catch(() => {});
  }, POLL_INTERVAL_MS);
});
