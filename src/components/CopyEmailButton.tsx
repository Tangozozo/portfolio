"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { PROFILE } from "@/data/profile";

interface CopyEmailButtonProps {
  variant?: "primary" | "subtle";
}

export function CopyEmailButton({ variant = "primary" }: CopyEmailButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  if (variant === "subtle") {
    return (
      <button
        type="button"
        onClick={handleCopy}
        className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--ink)]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>COPIED</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>COPY EMAIL</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="btn-tactile inline-flex items-center gap-3 bg-[var(--ink)] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#020203] hover:bg-[var(--accent)]"
      aria-live="polite"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>COPIED — {PROFILE.email}</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" aria-hidden="true" />
          <span>{PROFILE.email}</span>
        </>
      )}
    </button>
  );
}
