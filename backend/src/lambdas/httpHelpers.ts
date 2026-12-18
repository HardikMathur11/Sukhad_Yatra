export interface ApiGatewayEvent {
  body?: string | null;
  pathParameters?: Record<string, string | undefined>;
  queryStringParameters?: Record<string, string | undefined>;
}

export interface ApiGatewayResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export function jsonResponse(statusCode: number, data: unknown): ApiGatewayResponse {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    },
    body: JSON.stringify(data),
  };
}

export function parseBody<T = Record<string, any>>(event: ApiGatewayEvent): T {
  if (!event.body) return {} as T;
  try {
    return typeof event.body === 'string' ? JSON.parse(event.body) : (event.body as T);
  } catch {
    return {} as T;
  }
}
