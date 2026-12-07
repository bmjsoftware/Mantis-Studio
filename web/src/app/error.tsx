"use client";
import Link from "next/link";
import { useEffect } from "react";

/** Shown if a page crashes. Writing is autosaved (and kept in the browser until saved), so say so. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="font-serif text-3xl font-semibold">Something went wrong on this page</h1>
      <p className="max-w-md text-muted">
        Your writing is safe: MANTIS saves as you type and keeps a copy in this browser until the server has it. Try again, and if it keeps happening, email
        mantisstudio.app@gmail.com{error.digest ? ` with code ${error.digest}` : ""}.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/app" className="btn-ghost">
          Go to my books
        </Link>
      </div>
    </main>
  );
}
