/**
 * Paid plans open only when NEXT_PUBLIC_PAYMENTS_LIVE=1 (set with Stripe live keys). Until then
 * Upgrade buttons collect a waitlist and checkout is refused, so test-mode Stripe can't be used
 * to get paid plans for free in production.
 */
export const paymentsLive = () => process.env.NEXT_PUBLIC_PAYMENTS_LIVE === "1";
