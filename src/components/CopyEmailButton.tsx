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
        className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--ink)] hover:border-[var(--ink)]"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Email copied</span>
          </>
        ) : (
          <>
            <Copy className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Copy email</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="btn-tactile inline-flex items-center gap-3 rounded-full bg-[var(--accent)] px-7 py-4 text-sm font-semibold text-[#070709] hover:bg-[#ff6448]"
      aria-live="polite"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>Copied — {PROFILE.email}</span>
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
