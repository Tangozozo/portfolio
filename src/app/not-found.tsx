import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[82vh] flex-col items-center justify-center px-6 text-center">
      <p className="stamp-silver px-3 py-1 font-mono text-xs uppercase">
        ERR // 404
      </p>
      <h1 className="mt-5 font-display text-5xl font-medium italic tracking-tight text-[var(--ink)] md:text-7xl">
        Record not found.
      </h1>
      <p className="mt-3 max-w-md font-mono text-xs text-[var(--ink-muted)]">
        THE REQUESTED DOSSIER DOES NOT EXIST OR HAS BEEN MOVED.
      </p>
      <Link
        href="/"
        className="btn-tactile mt-8 inline-flex items-center gap-2 bg-[var(--ink)] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#030304] hover:bg-[var(--accent)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Return to Sheet
      </Link>
    </div>
  );
}
