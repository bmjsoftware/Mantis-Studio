import type { NextConfig } from "next";

/**
 * Content-Security-Policy: only our own site, Supabase (data and sign-in) and Stripe (checkout
 * redirects) may load scripts, connect or frame. Shipped as Report-Only first: the browser logs
 * anything it would block, nothing is blocked. Switch CSP_ENFORCE to true once a live check
 * shows no violations in the console.
 */
const CSP_ENFORCE = false;
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "frame-src 'self' https://checkout.stripe.com https://billing.stripe.com",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  experimental: {
    // Manuscript imports are uploaded through a server action; allow novel-sized files.
    serverActions: { bodySizeLimit: "8mb" },
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    ];
    // The dev server needs eval for hot reload, so the policy applies to production builds only.
    if (process.env.NODE_ENV === "production") {
      security.push({ key: CSP_ENFORCE ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: csp });
    }
    return [{ source: "/(.*)", headers: security }];
  },
};

export default nextConfig;
