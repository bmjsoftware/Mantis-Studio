/** Where Stripe sends billing events, and which events the webhook route handles. */
export const WEBHOOK_PATH = "/api/stripe/webhook";

export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
] as const;

/** The webhook URL for a site address (trailing slashes ignored). */
export function webhookUrl(site: string): string {
  return `${site.replace(/\/+$/, "")}${WEBHOOK_PATH}`;
}
