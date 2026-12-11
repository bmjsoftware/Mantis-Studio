import { describe, expect, it, vi } from "vitest";
import { artPath, uniqueSpecs } from "./art-store";
import { autoFeaturesAllowed, getPlan, planFor } from "./plans";
import { countToday, DAILY_AI_REQUESTS, DAILY_PICTURES, usedToday } from "./quota";

vi.mock("./supabase/server", () => ({ createAdminClient: () => ({}) }));

describe("plans and caps", () => {
  it("keeps Word and EPUB export on paid plans only", () => {
    expect(planFor({ plan: "free" }).docxExport).toBe(false);
    expect(planFor({ plan: "pro" }).docxExport).toBe(true);
    expect(planFor({ plan: "free", is_admin: true }).docxExport).toBe(true);
    expect(getPlan("nonsense").id).toBe("free");
  });
  it("has the agreed daily caps", () => {
    expect(DAILY_PICTURES).toEqual({ free: 4, pro: 12, studio: 24 });
    expect(DAILY_AI_REQUESTS.free).toBeLessThan(DAILY_AI_REQUESTS.pro);
  });
  it("lets free writers use automatic features only with their own key", () => {
    expect(autoFeaturesAllowed({ plan: "free" })).toBe(false);
    expect(autoFeaturesAllowed({ plan: "free", ai_key_encrypted: "x" })).toBe(true);
    expect(autoFeaturesAllowed({ plan: "pro" })).toBe(true);
  });
  it("counts a writer's day under their own UTC-day period", async () => {
    const rpc = vi.fn(async () => ({}));
    const maybeSingle = vi.fn(async () => ({ data: { requests: 3 } }));
    const chain = { select: () => chain, eq: () => chain, maybeSingle };
    const admin = { rpc, from: () => chain } as never;
    expect(await usedToday(admin, "u1", "art")).toBe(3);
    await countToday(admin, "u1", "ai");
    expect(rpc).toHaveBeenCalledWith("add_ai_usage", { p_user: "u1", p_period: `ai-day:${new Date().toISOString().slice(0, 10)}`, p_tokens: 0 });
  });
});

describe("stored pictures", () => {
  it("live only in the writer's own folder, one file per exact setting", () => {
    const spec = { prompt: "a lighthouse", seed: 7, width: 1200, height: 1920 };
    expect(artPath("user-1", spec)).toMatch(/^user-1\/[0-9a-f]{40}$/);
    expect(artPath("user-1", spec)).toBe(artPath("user-1", { ...spec }));
    expect(artPath("user-1", { ...spec, seed: 8 })).not.toBe(artPath("user-1", spec));
  });
  it("deletes a picture listed twice only once", () => {
    const a = { prompt: "a lighthouse", seed: 1, width: 1200, height: 1920 };
    const b = { ...a, seed: 2 };
    expect(uniqueSpecs("user-1", [a, { ...a }, b])).toEqual([a, b]);
  });
});
