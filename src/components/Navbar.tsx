"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Contrast,
  Menu,
  Terminal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { PROFILE } from "@/data/profile";
import { playMetalClick, setSoundEnabled } from "@/lib/sound";

const NAV_LINKS = [
  { index: "01", label: "WORK", href: "/#work" },
  { index: "02", label: "LAB", href: "/#lab" },
  { index: "03", label: "SPEC", href: "/#capabilities" },
  { index: "04", label: "CONTACT", href: "/#contact" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [clock, setClock] = useState("00:00:00");
  const [xerox, setXerox] = useState(false);
  const [sfx, setSfx] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString("en-GB", {
          timeZone: "Europe/Paris",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleXerox = () => {
    const next = !xerox;
    setXerox(next);
    document.documentElement.classList.toggle("xerox-mode", next);
    playMetalClick();
  };

  const toggleSfx = () => {
    const next = !sfx;
    setSfx(next);
    setSoundEnabled(next);
  };

  const openTerminal = () => {
    setOpen(false);
    playMetalClick();
    window.dispatchEvent(new CustomEvent("td:open-terminal"));
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Dossier ID */}
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[var(--ink)]"
          >
            <span
              className="inline-block h-2 w-2 bg-[var(--blood)] transition-transform duration-200 group-hover:scale-125"
              aria-hidden="true"
            />
            <span className="font-semibold">TD—26</span>
          </Link>
          <span
            className="hidden h-4 w-px bg-[var(--line)] sm:inline-block"
            aria-hidden="true"
          />
          <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline-block">
            MPL {clock} CET
          </span>
        </div>

        {/* Center: Indexed Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => playMetalClick()}
              className="link-underline inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.12em] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
            >
              <span className="text-[10px] text-[var(--accent)]">
                {item.index}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Right: XEROX, SFX, CLI, GitHub */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={toggleXerox}
            aria-pressed={xerox}
            title="Toggle 1-bit Xerox print filter"
            className={`btn-tactile inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
              xerox
                ? "border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                : "border-[var(--line)] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            }`}
          >
            <Contrast className="h-3 w-3" aria-hidden="true" />
            <span>XEROX</span>
          </button>

          <button
            type="button"
            onClick={toggleSfx}
            aria-pressed={sfx}
            title="Toggle live generative dark-ambient synth & SFX (0 KB assets)"
            className={`btn-tactile inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
              sfx
                ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--ink)]"
                : "border-[var(--line)] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            }`}
          >
            {sfx ? (
              <Volume2 className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3 w-3" aria-hidden="true" />
            )}
            <span>AUDIO</span>
          </button>

          <button
            type="button"
            onClick={openTerminal}
            className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            title="Open interactive terminal (press /)"
          >
            <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>CLI</span>
            <kbd className="border border-[var(--line)] px-1 text-[10px] text-[var(--ink-muted)]">
              /
            </kbd>
          </button>

          <a
            href={PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tactile inline-flex items-center gap-1.5 border border-[var(--line)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            <span>GH</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Mobile triggers */}
        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={toggleXerox}
            aria-label="Toggle Xerox mode"
            aria-pressed={xerox}
            className={`btn-tactile inline-flex h-9 w-9 items-center justify-center border ${
              xerox
                ? "border-[var(--ink)] bg-[var(--ink)] text-[#020203]"
                : "border-[var(--line)] text-[var(--ink-muted)]"
            }`}
          >
            <Contrast className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleSfx}
            aria-label="Toggle sound effects"
            aria-pressed={sfx}
            className={`btn-tactile inline-flex h-9 w-9 items-center justify-center border ${
              sfx
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-[var(--line)] text-[var(--ink-muted)]"
            }`}
          >
            {sfx ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={openTerminal}
            aria-label="Open interactive terminal"
            className="btn-tactile inline-flex h-9 w-9 items-center justify-center border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--accent)]"
          >
            <Terminal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="btn-tactile inline-flex h-9 w-9 items-center justify-center border border-[var(--line)] text-[var(--ink)]"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--line)] bg-[var(--bg)] px-6 py-6 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col divide-y divide-[var(--line)]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-3.5 font-mono text-sm tracking-[0.14em] text-[var(--ink)]"
              >
                <span>{item.label}</span>
                <span className="text-xs text-[var(--accent)]">№ {item.index}</span>
              </Link>
            ))}
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between py-3.5 font-mono text-xs text-[var(--accent)]"
            >
              <span>GITHUB // @{PROFILE.githubHandle}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
