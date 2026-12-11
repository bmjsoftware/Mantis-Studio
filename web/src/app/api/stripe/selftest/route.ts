import { NextResponse } from "next/server";
import { ensurePriceId, siteUrl, stripe, stripeConfigured, syncSubscription } from "@/lib/stripe";
import { WEBHOOK_EVENTS, WEBHOOK_PATH, webhookUrl } from "@/lib/stripe-webhook";
import { createAdminClient, getProfile, requireUser } from "@/lib/supabase/server";

export const maxDuration = 60;

/**
 * Billing self-test (admins only, Stripe TEST mode only). Runs the real subscription path with
 * Stripe's own test payment method, so nobody has to type a card:
 *   price exists → test customer → subscribe to Pro → plan syncs to "pro" → cancel → plan back to
 *   "free" → admin's billing fields restored → test customer deleted. Also checks the webhook.
 */
export async function POST() {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const profile = await getProfile(user.id, user.email);
  if (!profile.is_admin) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  if (!stripeConfigured()) return NextResponse.json({ error: "Stripe isn't configured." }, { status: 503 });
  if (!(process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_") && !(process.env.STRIPE_SECRET_KEY ?? "").startsWith("rk_test_")) {
    return NextResponse.json({ error: "The self-test only runs in Stripe test mode." }, { status: 400 });
  }

  const s = stripe();
  const admin = createAdminClient();
  const steps: { step: string; ok: boolean; detail?: string }[] = [];
  const check = (step: string, ok: boolean, detail?: string) => steps.push({ step, ok, detail });
  const planNow = async () => (await admin.from("profiles").select("plan").eq("id", user.id).single()).data?.plan;

  // Keep the admin's real billing fields so they can be put back exactly.
  const { data: before } = await admin
    .from("profiles")
    .select("plan, stripe_customer_id, stripe_subscription_id, subscription_status, current_period_end")
    .eq("id", user.id)
    .single();

  let customerId: string | null = null;
  try {
    const price = await ensurePriceId("pro", "month");
    check("Pro monthly price exists", !!price, price);

    const customer = await s.customers.create({ email: user.email ?? undefined, name: "MANTIS billing self-test", metadata: { user_id: user.id, selftest: "1" } });
    customerId = customer.id;
    const pm = await s.paymentMethods.attach("pm_card_visa", { customer: customer.id });
    await s.customers.update(customer.id, { invoice_settings: { default_payment_method: pm.id } });
    check("Test customer with Stripe's test card", true, customer.id);

    const sub = await s.subscriptions.create({ customer: customer.id, items: [{ price }], metadata: { user_id: user.id, selftest: "1" } });
    check("Subscription created and paid", sub.status === "active", sub.status);

    await syncSubscription(sub.id, user.id);
    const afterPay = await planNow();
    check('Plan switches to "pro" after payment', afterPay === "pro", String(afterPay));

    await s.subscriptions.cancel(sub.id);
    await syncSubscription(sub.id, user.id);
    const afterCancel = await planNow();
    check('Plan returns to "free" after cancelling', afterCancel === "free", String(afterCancel));

    // The webhook is created here (test mode, admins only) when it's missing, so its account always
    // matches the key the site uses. Its signing secret is never returned or stored: the webhook
    // route re-fetches each event from Stripe instead.
    const target = webhookUrl(siteUrl());
    const hooks = await s.webhookEndpoints.list({ limit: 100 });
    let hook = hooks.data.find((h) => h.url === target) ?? hooks.data.find((h) => h.url.includes(WEBHOOK_PATH));
    let created = false;
    if (!hook && target.startsWith("https://")) {
      hook = await s.webhookEndpoints.create({ url: target, enabled_events: [...WEBHOOK_EVENTS], description: "MANTIS Studio (created by the billing self-test)" });
      created = true;
    }
    check(
      "Webhook endpoint is set up and enabled",
      !!hook && hook.status === "enabled",
      hook ? `${hook.url} (${hook.status}${created ? ", just created" : ""})` : `none found for ${target}`,
    );
  } catch (e) {
    check("Stripe call", false, e instanceof Error ? e.message : String(e));
  } finally {
    if (before) await admin.from("profiles").update(before).eq("id", user.id);
    if (customerId) await s.customers.del(customerId).catch(() => undefined);
  }

  const ok = steps.every((x) => x.ok);
  return NextResponse.json({ ok, steps }, { status: ok ? 200 : 500 });
}
