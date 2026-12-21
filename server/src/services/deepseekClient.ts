import { config } from "../lib/config.js";
import { recordHttpModelCall } from "./modelCallLog.js";

export type DeepSeekFailureKind = "configuration" | "authentication" | "rate-limit" | "provider" | "timeout" | "invalid-output";

export class DeepSeekCallError extends Error {
  constructor(
    readonly kind: DeepSeekFailureKind,
    readonly status?: number,
  ) {
    super(`DeepSeek request failed: ${kind}${status === undefined ? "" : ` (HTTP ${status})`}`);
    this.name = "DeepSeekCallError";
  }
}

export type DeepSeekJsonRequest<T> = {
  readonly prompt: string;
  readonly jsonSchema: object;
  readonly parse: (value: unknown) => T;
  readonly route: string;
  readonly model?: string;
  readonly signal?: AbortSignal;
};

export type DeepSeekClientDeps = {
  readonly fetchImpl?: typeof fetch;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly model?: string;
};

function failureKind(status: number): DeepSeekFailureKind {
  if (status === 401 || status === 403) return "authentication";
  if (status === 429) return "rate-limit";
  if (status >= 500) return "provider";
  return "configuration";
}

function structuredPrompt(prompt: string, jsonSchema: object): string {
  return [
    prompt,
    "Return only a JSON object matching this schema. Do not include markdown fences or prose.",
    JSON.stringify(jsonSchema),
  ].join("\n\n");
}

function parseJson<T>(text: string, parse: (value: unknown) => T): T {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first < 0 || last <= first) throw new DeepSeekCallError("invalid-output");
  try {
    return parse(JSON.parse(text.slice(first, last + 1)) as unknown);
  } catch {
    throw new DeepSeekCallError("invalid-output");
  }
}

/** Makes a JSON-mode request and validates the parsed response at the application boundary. */
export async function requestDeepSeekJson<T>(
  request: DeepSeekJsonRequest<T>,
  deps: DeepSeekClientDeps = {},
): Promise<{ readonly value: T; readonly model: string }> {
  const apiKey = deps.apiKey ?? config.deepseekKey;
  const baseUrl = deps.baseUrl ?? config.deepseekBaseUrl;
  const model = request.model ?? deps.model ?? config.deepseekModel;
  if (!apiKey || !model) throw new DeepSeekCallError("configuration");

  const fetchImpl = deps.fetchImpl ?? fetch;
  let prompt = structuredPrompt(request.prompt, request.jsonSchema);
  for (let attempt = 0; attempt < 2; attempt++) {
    request.signal?.throwIfAborted();
    const startedAt = Date.now();
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          thinking: { type: "enabled" },
          reasoning_effort: "high",
          max_tokens: 65_536,
        }),
        ...(request.signal ? { signal: request.signal } : {}),
      });
    } catch {
      recordHttpModelCall({
        provider: "deepseek-http",
        route: request.route,
        model,
        requestBody: prompt,
        ok: false,
        failureKind: request.signal?.aborted ? "aborted" : "network",
        durationMs: Date.now() - startedAt,
      });
      throw new DeepSeekCallError(request.signal?.aborted ? "timeout" : "provider");
    }

    if (!response.ok) {
      recordHttpModelCall({
        provider: "deepseek-http",
        route: request.route,
        model,
        requestBody: prompt,
        ok: false,
        failureKind: `http-${response.status}`,
        durationMs: Date.now() - startedAt,
      });
      throw new DeepSeekCallError(failureKind(response.status), response.status);
    }

    const body = await response.json() as {
      choices?: { message?: { content?: string | null } }[];
    };
    const text = body.choices?.[0]?.message?.content ?? "";
    try {
      const value = parseJson(text, request.parse);
      recordHttpModelCall({
        provider: "deepseek-http",
        route: request.route,
        model,
        requestBody: prompt,
        responseBody: text,
        ok: true,
        durationMs: Date.now() - startedAt,
      });
      return { value, model };
    } catch (error) {
      recordHttpModelCall({
        provider: "deepseek-http",
        route: request.route,
        model,
        requestBody: prompt,
        responseBody: text,
        ok: false,
        failureKind: "invalid-output",
        durationMs: Date.now() - startedAt,
      });
      if (attempt > 0) throw error;
      prompt += "\n\nYour previous output did not match the schema. Return only a corrected JSON object.";
    }
  }
  throw new DeepSeekCallError("invalid-output");
}