import { afterEach, describe, expect, it, vi } from "vitest";
import { resetModelCallSink, setModelCallSink, type ModelCallEntry } from "../src/services/modelCallLog.js";
import { requestDeepSeekJson } from "../src/services/deepseekClient.js";

afterEach(() => resetModelCallSink());

describe("requestDeepSeekJson", () => {
  it("uses DeepSeek JSON mode, validates the schema and records the call", async () => {
    const calls: ModelCallEntry[] = [];
    setModelCallSink((call) => calls.push({
      provider: call.provider,
      route: call.route,
      prompt: call.prompt,
      outcome: call.outcome,
      ...(call.model ? { model: call.model } : {}),
      ...(call.response ? { response: call.response } : {}),
    }));
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body).toMatchObject({
        model: "deepseek-test",
        response_format: { type: "json_object" },
      });
      return Response.json({ choices: [{ message: { content: '{"answer":"ok"}' } }] });
    });

    const result = await requestDeepSeekJson({
      prompt: "Return the answer.",
      jsonSchema: { type: "object", properties: { answer: { type: "string" } } },
      parse: (value) => {
        if (typeof value !== "object" || value === null || typeof (value as { answer?: unknown }).answer !== "string") {
          throw new Error("invalid answer");
        }
        return value as { answer: string };
      },
      route: "test",
    }, {
      apiKey: "test-key",
      baseUrl: "https://api.deepseek.test",
      model: "deepseek-test",
      fetchImpl,
    });

    expect(result).toEqual({ value: { answer: "ok" }, model: "deepseek-test" });
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(calls).toMatchObject([{ provider: "deepseek-http", route: "test", outcome: "succeeded" }]);
    expect(JSON.stringify(calls)).not.toContain("test-key");
  });

  it("repairs malformed structured output once", async () => {
    const fetchImpl = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "not json" } }] }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"answer":"fixed"}' } }] }));

    const result = await requestDeepSeekJson({
      prompt: "Return the answer.",
      jsonSchema: { type: "object", properties: { answer: { type: "string" } } },
      parse: (value) => value as { answer: string },
      route: "repair-test",
    }, {
      apiKey: "test-key",
      baseUrl: "https://api.deepseek.test",
      model: "deepseek-test",
      fetchImpl,
    });

    expect(result.value).toEqual({ answer: "fixed" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(String(fetchImpl.mock.calls[1]?.[1]?.body)).toContain("did not match the schema");
  });
});