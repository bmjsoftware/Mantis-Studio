"use client";
import { useState } from "react";
import { joinWaitlist } from "@/app/app/actions";
import { paymentsLive } from "@/lib/payments";
import type { Interval, PlanId } from "@/lib/plans";

export default function UpgradeButton({
  plan,
  interval = "month",
  className,
  children,
}: {
  plan: PlanId;
  interval?: Interval;
  className?: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [joined, setJoined] = useState(false);

  async function go() {
    setBusy(true);
    setErr("");
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, interval }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.url) {
      window.location.href = data.url;
    } else {
      setErr(data.error ?? "Could not start checkout.");
      setBusy(false);
    }
  }

  // Paid plans aren't open yet: collect interest instead of showing a checkout that can't take money.
  if (!paymentsLive()) {
    return (
      <>
        <button
          onClick={async () => {
            setBusy(true);
            const res = await joinWaitlist(plan);
            setBusy(false);
            if (res.error) setErr(res.error);
            else setJoined(true);
          }}
          disabled={busy || joined}
          className={className}
        >
          {joined ? "You're on the list" : busy ? "Saving…" : "Coming soon · Notify me"}
        </button>
        {joined && <p className="mt-2 text-xs text-muted">We&apos;ll email you when {plan === "studio" ? "Studio" : "Pro"} opens. Everything in Free works today.</p>}
        {err && <p className="mt-2 text-xs text-danger">{err}</p>}
      </>
    );
  }

  return (
    <>
      <button onClick={go} disabled={busy} className={className}>
        {busy ? "Redirecting…" : children}
      </button>
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </>
  );
}
