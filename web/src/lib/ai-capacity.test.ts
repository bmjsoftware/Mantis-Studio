import { afterEach, describe, expect, it, vi } from "vitest";
import { AiError, callModel, isDailyLimit, SHARED_FULL_MESSAGE, SHARED_GROQ_MODELS } from "./ai";

const ok = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }], usage: { total_tokens: 10 } }), { status: 200 });
const limit = (kind: "day" | "minute") =>
  new Response(JSON.stringify({ error: { message: `Rate limit reached for model on tokens per ${kind} (${kind === "day" ? "TPD" : "TPM"})` } }), { status: 429 });
const msgs = [{ role: "user", content: "hi" }];

afterEach(() => vi.unstubAllGlobals());

describe("shared AI capacity", () => {
  it("recognises Groq's daily limit", () => {
    expect(isDailyLimit("Limit 200000, Used 199990 on tokens per day (TPD)")).toBe(true);
    expect(isDailyLimit("on tokens per minute (TPM)")).toBe(false);
  });

  it("moves to the next model when one model's day is used up", async () => {
    const seen: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      const model = JSON.parse(String(init.body)).model as string;
      seen.push(model);
      return model === SHARED_GROQ_MODELS[0] ? limit("day") : ok("hello");
    });
    const r = await callModel({ provider: "groq", apiKey: "key-aaaaaa", model: SHARED_GROQ_MODELS[0], messages: msgs, fallbacks: SHARED_GROQ_MODELS });
    expect(r.text).toBe("hello");
    expect(seen).toEqual([SHARED_GROQ_MODELS[0], SHARED_GROQ_MODELS[1]]);
  });

  it("says the shared AI is full, with a key prompt, when every model is used up", async () => {
    vi.stubGlobal("fetch", async () => limit("day"));
    const err = await callModel({ provider: "groq", apiKey: "key-bbbbbb", model: SHARED_GROQ_MODELS[0], messages: msgs, fallbacks: SHARED_GROQ_MODELS }).catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.message).toBe(SHARED_FULL_MESSAGE);
    expect(err.needsKey).toBe(true);
    // Remembered until midnight: the next request doesn't even call Groq.
    const calls = vi.fn(async () => ok("x"));
    vi.stubGlobal("fetch", calls);
    await expect(callModel({ provider: "groq", apiKey: "key-bbbbbb", messages: msgs, fallbacks: SHARED_GROQ_MODELS })).rejects.toThrow(SHARED_FULL_MESSAGE);
    expect(calls).not.toHaveBeenCalled();
  });

  it("never switches models on a writer's own key", async () => {
    const seen: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      seen.push(JSON.parse(String(init.body)).model);
      return ok("mine");
    });
    await callModel({ provider: "groq", apiKey: "key-cccccc", model: "llama-3.3-70b-versatile", messages: msgs });
    expect(seen).toEqual(["llama-3.3-70b-versatile"]);
  });
});
