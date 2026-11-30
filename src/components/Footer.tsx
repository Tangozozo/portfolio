import Link from "next/link";
import { PROFILE } from "@/data/profile";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between md:px-10">
        <p className="font-mono">
          © {new Date().getFullYear()} {PROFILE.name} — {PROFILE.location}
        </p>
        <div className="flex flex-wrap items-center gap-6 font-mono">
          <Link href="/#work" className="transition-colors hover:text-[var(--ink)]">
            Work
          </Link>
          <a
            href={PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--ink)]"
          >
            GitHub
          </a>
          <a
            href={`mailto:${PROFILE.email}`}
            className="transition-colors hover:text-[var(--ink)]"
          >
            Email
          </a>
        </div>
      </div>
    </footer>
  );
}
