import Link from "next/link";
import Logo from "@/components/ui/Logo";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <h1 className="font-serif text-3xl font-semibold">This page isn&apos;t here</h1>
      <p className="max-w-md text-muted">The link may be old, or the book may have been moved to the Trash. Your writing is safe.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/app" className="btn-primary">
          Go to my books
        </Link>
        <Link href="/" className="btn-ghost">
          Home
        </Link>
      </div>
    </main>
  );
}
