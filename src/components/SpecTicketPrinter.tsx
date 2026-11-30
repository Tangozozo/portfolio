"use client";

import { useState, type FormEvent } from "react";
import { Check, Copy, Mail, Printer } from "lucide-react";
import { PROFILE } from "@/data/profile";
import { playThermalPrint } from "@/lib/sound";

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateAsciiMatrix(seed: string): string[] {
  const chars = ["█", "▓", "▒", "░", "·"];
  const rows: string[] = [];
  let state = hashString(seed.toUpperCase() || "TD-26");
  for (let r = 0; r < 4; r++) {
    let line = "";
    for (let c = 0; c < 28; c++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const bit = (state >>> 28) % chars.length;
      line += chars[bit];
    }
    rows.push(line);
  }
  return rows;
}

interface PrintedSlip {
  visitor: string;
  code: string;
  issuedAt: string;
  matrix: string[];
  binary: string;
}

export function SpecTicketPrinter() {
  const [name, setName] = useState("");
  const [slip, setSlip] = useState<PrintedSlip | null>(null);
  const [printCount, setPrintCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const handlePrint = (e: FormEvent) => {
    e.preventDefault();
    playThermalPrint();
    const cleaned = name.trim() || "RECRUITER / GUEST";
    const h = hashString(`${cleaned}-${printCount + 1}`);
    const code = `TD-${(h & 0xffffff).toString(16).toUpperCase().padStart(6, "0")}`;
    const binary = cleaned
      .slice(0, 6)
      .split("")
      .map((ch) => ch.charCodeAt(0).toString(2).padStart(8, "0"))
      .join(" ");

    const issuedAt = new Date().toLocaleString("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    setSlip({
      visitor: cleaned.toUpperCase(),
      code,
      issuedAt: `${issuedAt} CET`,
      matrix: generateAsciiMatrix(cleaned),
      binary,
    });
    setPrintCount((c) => c + 1);
  };

  const copySlipText = async () => {
    if (!slip) return;
    const text = [
      `=== TD-PRESS // SPECIFICATION SLIP ===`,
      `REF      : ${slip.code}`,
      `ISSUED TO: ${slip.visitor}`,
      `CANDIDATE: ${PROFILE.name} (${PROFILE.role})`,
      `EMAIL    : ${PROFILE.email}`,
      `GITHUB   : ${PROFILE.github}`,
      `BASE     : ${PROFILE.location}`,
      `ISSUED   : ${slip.issuedAt}`,
      `======================================`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently
    }
  };

  return (
    <div className="border border-[var(--line)] bg-[var(--bg)]">
      {/* Printer Header */}
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-5 py-3">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)]">
          <Printer className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>TD-PRESS // SPEC SLIP GENERATOR</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
          READY
        </span>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handlePrint}
        className="border-b border-[var(--line)] p-5"
      >
        <label
          htmlFor="td-press-visitor"
          className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]"
        >
          Enter your name or company to print a custom contact pass
        </label>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <input
            id="td-press-visitor"
            type="text"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sarah · Tech Recruiter"
            className="flex-1 border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="btn-tactile inline-flex items-center justify-center gap-2 bg-[var(--ink)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#020203] hover:bg-[var(--accent)]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Slip
          </button>
        </div>
      </form>

      {/* Thermal Eject Slot */}
      <div className="p-5">
        <div
          className="mb-3 h-1.5 w-full bg-[var(--surface-2)] shadow-inner"
          aria-hidden="true"
        />

        {slip ? (
          <div
            key={printCount}
            className="animate-slip-eject border border-[var(--line-strong)] bg-[var(--surface)] p-5 font-mono text-xs"
          >
            <div className="flex items-start justify-between gap-4 border-b border-dashed border-[var(--line-strong)] pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                  BLACK-BOX DOSSIER // PASS
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--ink)]">
                  {slip.visitor}
                </p>
              </div>
              <span className="stamp-blood px-2 py-0.5 text-[10px] font-semibold">
                {slip.code}
              </span>
            </div>

            {/* Deterministic ASCII visual pattern */}
            <pre
              aria-hidden="true"
              className="my-4 overflow-hidden border border-[var(--line)] bg-[var(--bg)] p-3 text-center text-[11px] leading-[1.15] tracking-[0.12em] text-[var(--accent)]/90 select-none"
            >
              {slip.matrix.join("\n")}
            </pre>

            <div className="space-y-1.5 text-[11px] text-[var(--ink-muted)]">
              <div className="flex justify-between gap-4">
                <span>CANDIDATE</span>
                <span className="text-[var(--ink)]">{PROFILE.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>DIRECT</span>
                <span className="text-[var(--ink)]">{PROFILE.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>ISSUED</span>
                <span className="text-[var(--ink)]">{slip.issuedAt}</span>
              </div>
            </div>

            <p className="mt-3 truncate border-t border-dashed border-[var(--line)] pt-2.5 text-[9px] text-[var(--ink-muted)]/70">
              BIN: {slip.binary}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copySlipText}
                className="btn-tactile inline-flex items-center gap-1.5 border border-[var(--line-strong)] bg-[var(--bg)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:border-[var(--accent)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                    <span>SLIP COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                    <span>COPY SLIP</span>
                  </>
                )}
              </button>
              <a
                href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(
                  `[${slip.code}] Hello Tanguy — from ${slip.visitor}`
                )}`}
                className="btn-tactile inline-flex items-center gap-1.5 border border-[var(--accent)] bg-[var(--accent-dim)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:bg-[var(--accent)] hover:text-[#030304]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>START THREAD</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-[var(--line)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Awaiting input — print a unique specification slip above.
          </div>
        )}
      </div>
    </div>
  );
}
