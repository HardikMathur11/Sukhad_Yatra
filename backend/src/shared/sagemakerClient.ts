import { InvokeEndpointCommand, SageMakerRuntimeClient } from '@aws-sdk/client-sagemaker-runtime';
import { GoogleGenAI } from '@google/genai';

export interface SageMakerChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SageMakerInvokeOptions {
  systemInstruction: string;
  messages: SageMakerChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface SageMakerInvokeResult {
  reply: string;
  provider: 'amazon-sagemaker' | 'gemini' | 'openai';
  model: string;
}

export class SageMakerNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SageMakerNotConfiguredError';
  }
}

const sagemakerRuntime = new SageMakerRuntimeClient({
  region: process.env.AWS_REGION || 'ap-south-1',
});

function hasRealValue(val: string | undefined, placeholders: string[] = []): string | null {
  const trimmed = (val || '').trim();
  if (!trimmed || placeholders.includes(trimmed)) return null;
  return trimmed;
}

function getEndpointConfig() {
  const endpointName = hasRealValue(process.env.SAGEMAKER_ENDPOINT_NAME);
  const apiKey = hasRealValue(process.env.SAGEMAKER_API_KEY, [
    'YOUR_SAGEMAKER_API_KEY',
    'MY_SAGEMAKER_API_KEY',
  ]);
  const inferenceUrl = hasRealValue(process.env.SAGEMAKER_INFERENCE_URL);
  const geminiKey = hasRealValue(process.env.GEMINI_API_KEY, ['MY_GEMINI_API_KEY']);
  const openaiKey = hasRealValue(process.env.OPENAI_API_KEY, ['MY_OPENAI_API_KEY']);

  return {
    endpointName,
    apiKey,
    inferenceUrl,
    geminiKey,
    openaiKey,
  };
}

/** Returns true when at least one Amazon SageMaker runtime, gateway, or fallback AI key is present. */
export function isSageMakerConfigured(): boolean {
  const cfg = getEndpointConfig();
  return Boolean(
    cfg.endpointName ||
      (cfg.apiKey && cfg.inferenceUrl) ||
      cfg.geminiKey ||
      cfg.openaiKey
  );
}

async function invokeAwsSageMakerRuntime(
  endpointName: string,
  opts: SageMakerInvokeOptions
): Promise<SageMakerInvokeResult> {
  const payload = JSON.stringify({
    messages: [
      { role: 'system', content: opts.systemInstruction },
      ...opts.messages.map((m) => ({ role: m.role, content: m.content.trim() })),
    ],
    parameters: {
      temperature: opts.temperature ?? 0.25,
      max_new_tokens: opts.maxTokens ?? 1400,
    },
  });

  const res = await sagemakerRuntime.send(
    new InvokeEndpointCommand({
      EndpointName: endpointName,
      ContentType: 'application/json',
      Body: new TextEncoder().encode(payload),
    })
  );

  if (!res.Body) {
    throw new Error('Empty response body from Amazon SageMaker endpoint');
  }

  const rawText = new TextDecoder().decode(res.Body);
  const parsed: any = JSON.parse(rawText);
  const reply = String(
    (Array.isArray(parsed) ? parsed[0]?.generated_text : undefined) ??
      parsed?.choices?.[0]?.message?.content ??
      parsed?.generated_text ??
      parsed?.reply ??
      parsed?.output ??
      ''
  ).trim();

  if (!reply) {
    throw new Error('Amazon SageMaker endpoint returned empty text');
  }

  return {
    reply,
    provider: 'amazon-sagemaker',
    model: endpointName,
  };
}

async function invokeSageMakerInferenceUrl(
  inferenceUrl: string,
  apiKey: string,
  opts: SageMakerInvokeOptions
): Promise<SageMakerInvokeResult> {
  const model = process.env.SAGEMAKER_MODEL || 'amazon-sagemaker/jumpstart-llm';
  const res = await fetch(inferenceUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: opts.temperature ?? 0.25,
      max_tokens: opts.maxTokens ?? 1500,
      messages: [
        { role: 'system', content: opts.systemInstruction },
        ...opts.messages.map((m) => ({ role: m.role, content: m.content.trim() })),
      ],
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Amazon SageMaker AI returned ${res.status}: ${errText}`);
  }

  const json: any = await res.json();
  const reply = String(json?.choices?.[0]?.message?.content || '').trim();
  if (!reply) {
    throw new Error('Empty response from Amazon SageMaker model');
  }

  return {
    reply,
    provider: 'amazon-sagemaker',
    model,
  };
}

/** Invokes Amazon SageMaker (AWS Runtime SDK or configured inference endpoint URL), with Gemini/OpenAI fallback. */
export async function invokeSageMakerChat(
  opts: SageMakerInvokeOptions
): Promise<SageMakerInvokeResult> {
  const cfg = getEndpointConfig();

  if (cfg.endpointName) {
    try {
      return await invokeAwsSageMakerRuntime(cfg.endpointName, opts);
    } catch (err) {
      if (!(cfg.apiKey && cfg.inferenceUrl) && !cfg.geminiKey && !cfg.openaiKey) {
        throw err;
      }
    }
  }

  if (cfg.apiKey && cfg.inferenceUrl) {
    return invokeSageMakerInferenceUrl(cfg.inferenceUrl, cfg.apiKey, opts);
  }

  if (cfg.geminiKey) {
    const ai = new GoogleGenAI({ apiKey: cfg.geminiKey });
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const contents = opts.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.trim() }],
    }));

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: opts.systemInstruction,
        temperature: opts.temperature ?? 0.35,
        maxOutputTokens: Math.min(1600, opts.maxTokens ?? 700),
      },
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      throw new Error('Empty response from Gemini model');
    }
    return { reply, provider: 'gemini', model };
  }

  if (cfg.openaiKey) {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.openaiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: opts.temperature ?? 0.35,
        max_tokens: opts.maxTokens ?? 700,
        messages: [
          { role: 'system', content: opts.systemInstruction },
          ...opts.messages.map((m) => ({ role: m.role, content: m.content.trim() })),
        ],
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`AI provider returned ${res.status}: ${errText}`);
    }
    const json: any = await res.json();
    const reply = String(json?.choices?.[0]?.message?.content || '').trim();
    if (!reply) {
      throw new Error('Empty response from OpenAI model');
    }
    return { reply, provider: 'openai', model };
  }

  throw new SageMakerNotConfiguredError(
    'Amazon SageMaker AI is not configured on the backend server (set SAGEMAKER_ENDPOINT_NAME, SAGEMAKER_API_KEY + SAGEMAKER_INFERENCE_URL, GEMINI_API_KEY, or OPENAI_API_KEY).'
  );
}
