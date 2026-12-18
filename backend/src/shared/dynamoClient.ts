import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';

const region = process.env.AWS_REGION || 'ap-south-1';
const endpoint = process.env.DYNAMODB_ENDPOINT || undefined;

const rawClient = new DynamoDBClient({
  region,
  ...(endpoint
    ? {
        endpoint,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'local',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'local',
        },
      }
    : {}),
});

export const docClient = DynamoDBDocumentClient.from(rawClient, {
  marshallOptions: { removeUndefinedValues: true },
});

export const TABLES = {
  TRIPS: process.env.TRIPS_TABLE || 'FogMode-Trips',
  TRAIN_STATUS: process.env.TRAIN_STATUS_TABLE || 'FogMode-TrainStatus',
  TIMETABLE: process.env.TIMETABLE_TABLE || 'FogMode-Timetable',
  ALERT_LOG: process.env.ALERT_LOG_TABLE || 'FogMode-AlertLog',
  DELAY_HISTORY: process.env.DELAY_HISTORY_TABLE || 'FogMode-DelayHistory',
  FARE_RULES: process.env.FARE_RULES_TABLE || 'FogMode-FareRules',
};

export async function ensureLocalTables(): Promise<boolean> {
  if (!endpoint) return false;
  const defs: Array<{ name: string; pk: string; sk?: string }> = [
    { name: TABLES.TRIPS, pk: 'trip_id' },
    { name: TABLES.TRAIN_STATUS, pk: 'train_date' },
    { name: TABLES.TIMETABLE, pk: 'station_dest' },
    { name: TABLES.ALERT_LOG, pk: 'trip_id', sk: 'timestamp' },
    { name: TABLES.DELAY_HISTORY, pk: 'train_no', sk: 'date_stn' },
    { name: TABLES.FARE_RULES, pk: 'city_mode' },
  ];

  try {
    for (const t of defs) {
      try {
        await rawClient.send(new DescribeTableCommand({ TableName: t.name }));
      } catch {
        await rawClient.send(
          new CreateTableCommand({
            TableName: t.name,
            BillingMode: 'PAY_PER_REQUEST',
            AttributeDefinitions: [
              { AttributeName: t.pk, AttributeType: 'S' },
              ...(t.sk ? [{ AttributeName: t.sk, AttributeType: 'S' as const }] : []),
            ],
            KeySchema: [
              { AttributeName: t.pk, KeyType: 'HASH' },
              ...(t.sk ? [{ AttributeName: t.sk, KeyType: 'RANGE' as const }] : []),
            ],
          })
        );
      }
    }
    return true;
  } catch {
    return false;
  }
}

// In-memory fallback store so local dev works even if Docker DynamoDB Local is not started
const memoryStore: Record<string, Map<string, Record<string, any>>> = {};

function getMemTable(tableName: string): Map<string, Record<string, any>> {
  if (!memoryStore[tableName]) {
    memoryStore[tableName] = new Map();
  }
  return memoryStore[tableName];
}

function keyToString(key: Record<string, any>): string {
  return Object.keys(key)
    .sort()
    .map((k) => `${k}=${key[k]}`)
    .join('|');
}

export async function dbGet<T = Record<string, any>>(
  tableName: string,
  key: Record<string, any>
): Promise<T | null> {
  try {
    const res = await docClient.send(new GetCommand({ TableName: tableName, Key: key }));
    return (res.Item as T) ?? null;
  } catch {
    return (getMemTable(tableName).get(keyToString(key)) as T) ?? null;
  }
}

export async function dbPut(
  tableName: string,
  item: Record<string, any>,
  keyFields: string[]
): Promise<void> {
  const key: Record<string, any> = {};
  for (const k of keyFields) key[k] = item[k];
  getMemTable(tableName).set(keyToString(key), item);

  try {
    await docClient.send(new PutCommand({ TableName: tableName, Item: item }));
  } catch {
    // Fallback already written to memoryStore
  }
}

export async function dbDelete(
  tableName: string,
  key: Record<string, any>
): Promise<void> {
  getMemTable(tableName).delete(keyToString(key));
  try {
    await docClient.send(new DeleteCommand({ TableName: tableName, Key: key }));
  } catch {
    // Fallback already deleted from memoryStore
  }
}

export async function dbScan<T = Record<string, any>>(tableName: string): Promise<T[]> {
  try {
    const res = await docClient.send(new ScanCommand({ TableName: tableName }));
    return (res.Items as T[]) ?? [];
  } catch {
    return Array.from(getMemTable(tableName).values()) as T[];
  }
}

export async function dbQueryByPk<T = Record<string, any>>(
  tableName: string,
  pkName: string,
  pkValue: string
): Promise<T[]> {
  try {
    const res = await docClient.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: `${pkName} = :pk`,
        ExpressionAttributeValues: { ':pk': pkValue },
      })
    );
    return (res.Items as T[]) ?? [];
  } catch {
    return Array.from(getMemTable(tableName).values()).filter(
      (item) => item[pkName] === pkValue
    ) as T[];
  }
}
