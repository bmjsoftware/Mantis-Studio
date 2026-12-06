import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlanId } from "./plans";

/**
 * Daily caps that protect shared free resources (the shared AI key, the free image allowance) so
 * one writer can't use them up for everyone. Counted per UTC day in ai_usage under "ai-day:"/"art-day:"
 * periods. Writers using their own AI key aren't capped for text.
 */
export const DAILY_AI_REQUESTS: Record<PlanId, number> = { free: 60, pro: 250, studio: 600 };
export const DAILY_PICTURES: Record<PlanId, number> = { free: 4, pro: 12, studio: 24 };

const today = () => new Date().toISOString().slice(0, 10);

export async function usedToday(admin: SupabaseClient, userId: string, kind: "ai" | "art"): Promise<number> {
  const { data } = await admin.from("ai_usage").select("requests").eq("user_id", userId).eq("period", `${kind}-day:${today()}`).maybeSingle();
  return data?.requests ?? 0;
}

export async function countToday(admin: SupabaseClient, userId: string, kind: "ai" | "art") {
  await admin.rpc("add_ai_usage", { p_user: userId, p_period: `${kind}-day:${today()}`, p_tokens: 0 });
}
