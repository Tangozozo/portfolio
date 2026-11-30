import Link from "next/link";
import { PROFILE } from "@/data/profile";

export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto grid max-w-[1440px] gap-4 px-4 py-6 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)] sm:grid-cols-3 sm:items-center sm:px-6 lg:px-8">
        <p>
          END OF SHEET · © {new Date().getFullYear()} {PROFILE.name}
        </p>
        <p className="sm:text-center">
          43.6108° N · 3.8767° E · MONTPELLIER
        </p>
        <div className="flex flex-wrap items-center gap-5 sm:justify-end">
          <Link href="/#work" className="transition-colors hover:text-[var(--ink)]">
            WORK
          </Link>
          <a
            href={PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--ink)]"
          >
            GITHUB
          </a>
          <a
            href={`mailto:${PROFILE.email}`}
            className="transition-colors hover:text-[var(--accent)]"
          >
            EMAIL
          </a>
        </div>
      </div>
    </footer>
  );
}
