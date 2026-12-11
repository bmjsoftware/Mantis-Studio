import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WEBHOOK_EVENTS, webhookUrl } from "./stripe-webhook";

describe("stripe webhook", () => {
  it("builds the webhook URL from the site address", () => {
    expect(webhookUrl("https://mantis-studio-lac.vercel.app")).toBe("https://mantis-studio-lac.vercel.app/api/stripe/webhook");
    expect(webhookUrl("https://example.com//")).toBe("https://example.com/api/stripe/webhook");
  });
  it("subscribes to exactly the events the webhook route handles", () => {
    const route = readFileSync(new URL("../app/api/stripe/webhook/route.ts", import.meta.url), "utf8");
    const handled = [...route.matchAll(/case "([a-z_.]+)"/g)].map((m) => m[1]).sort();
    expect([...WEBHOOK_EVENTS].sort()).toEqual(handled);
  });
});
