import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
        404
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[var(--ink)] md:text-6xl">
        Page not found.
      </h1>
      <p className="mt-4 max-w-md text-sm text-[var(--ink-muted)]">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/"
        className="btn-tactile mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 text-xs font-semibold text-[#070709] hover:bg-[var(--accent)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back home
      </Link>
    </div>
  );
}
