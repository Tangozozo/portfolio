"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Terminal, X } from "lucide-react";
import { CAPABILITIES, PROFILE } from "@/data/profile";
import { getProjectBySlug, PROJECTS } from "@/data/projects";

interface OutputLine {
  id: number;
  kind: "cmd" | "out" | "accent" | "error";
  text: string;
}

const INITIAL_LINES: OutputLine[] = [
  {
    id: 1,
    kind: "accent",
    text: "TD-OS // BLACK-BOX DOSSIER SHELL v2.0",
  },
  {
    id: 2,
    kind: "out",
    text: "Type 'help' for commands, or click a shortcut below. Press ESC to close.",
  },
];

const QUICK_COMMANDS = ["whoami", "projects", "cat ghoul-dex", "skills", "contact"];

export function TerminalDrawer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<OutputLine[]>(INITIAL_LINES);
  const nextId = useRef(3);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        return;
      }
      if (
        e.key === "/" &&
        !open &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener("td:open-terminal", onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("td:open-terminal", onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const pushLines = (entries: Array<{ kind: OutputLine["kind"]; text: string }>) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({ ...entry, id: nextId.current++ })),
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(" ").toLowerCase();

    if (cmd === "clear") {
      setLines(INITIAL_LINES);
      return;
    }

    const out: Array<{ kind: OutputLine["kind"]; text: string }> = [
      { kind: "cmd", text: `guest@td-26:~$ ${trimmed}` },
    ];

    if (cmd === "help") {
      out.push(
        { kind: "out", text: "AVAILABLE COMMANDS:" },
        { kind: "out", text: "  whoami          — Candidate profile & availability" },
        { kind: "out", text: "  projects / ls   — List all documented builds" },
        { kind: "out", text: "  cat <slug>      — Inspect project spec (e.g. cat ghoul-dex)" },
        { kind: "out", text: "  open <slug>     — Navigate to project case study" },
        { kind: "out", text: "  skills          — Technical stack & capabilities" },
        { kind: "out", text: "  contact         — Direct email, GitHub & phone" },
        { kind: "out", text: "  clear           — Reset terminal buffer" }
      );
    } else if (cmd === "whoami") {
      out.push(
        { kind: "accent", text: `${PROFILE.name.toUpperCase()} — ${PROFILE.role.toUpperCase()}` },
        { kind: "out", text: `LOCATION : ${PROFILE.location}` },
        { kind: "out", text: `STATUS   : ${PROFILE.availability}` },
        { kind: "out", text: "EDU      : BUT Informatique (2 yrs, IUT Amiens · CNED)" },
        { kind: "out", text: "FOCUS    : Fast web apps, real-time Python tooling, WebGL craft" }
      );
    } else if (cmd === "ls" || cmd === "projects") {
      out.push({ kind: "out", text: "INDEXED BUILDS (/projects):" });
      PROJECTS.forEach((p) => {
        out.push({
          kind: "out",
          text: `  [${p.index}] ${p.slug.padEnd(21, " ")} ${p.stack.join(" / ")}`,
        });
      });
      out.push({
        kind: "accent",
        text: "Tip: run 'cat ghoul-dex' or 'open vinted-live-monitor'",
      });
    } else if (cmd === "cat") {
      const project = getProjectBySlug(arg);
      if (!project) {
        out.push({
          kind: "error",
          text: `cat: '${arg || "(empty)"}' not found. Try: ${PROJECTS.map((p) => p.slug).join(", ")}`,
        });
      } else {
        out.push(
          { kind: "accent", text: `SPEC № ${project.index} // ${project.title.toUpperCase()} (${project.year})` },
          { kind: "out", text: `STACK   : ${project.stack.join(" / ")}` },
          { kind: "out", text: `SUMMARY : ${project.summary}` }
        );
        if (project.languages) {
          out.push({
            kind: "out",
            text: `LANGS   : ${project.languages.map((l) => `${l.name} ${l.percent}%`).join(" · ")}`,
          });
        }
        out.push({
          kind: "out",
          text: `Run 'open ${project.slug}' to open the full dossier.`,
        });
      }
    } else if (cmd === "open") {
      const project = getProjectBySlug(arg);
      if (!project) {
        out.push({
          kind: "error",
          text: `open: unknown slug '${arg}'. Try: ${PROJECTS.map((p) => p.slug).join(", ")}`,
        });
      } else {
        setOpen(false);
        router.push(`/projects/${project.slug}`);
        return;
      }
    } else if (cmd === "skills") {
      CAPABILITIES.forEach((cap) => {
        out.push({
          kind: "out",
          text: `  [${cap.index}] ${cap.title}: ${cap.items.join(" / ")}`,
        });
      });
    } else if (cmd === "contact") {
      out.push(
        { kind: "accent", text: "DIRECT CHANNELS:" },
        { kind: "out", text: `  EMAIL  : ${PROFILE.email}` },
        { kind: "out", text: `  GITHUB : ${PROFILE.github}` },
        { kind: "out", text: `  PHONE  : ${PROFILE.phone}` },
        { kind: "out", text: `  BASE   : ${PROFILE.location}` }
      );
    } else {
      out.push({
        kind: "error",
        text: `command not found: '${cmd}'. Type 'help' to see available commands.`,
      });
    }

    pushLines(out);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput("");
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive portfolio terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="flex h-[min(540px,82vh)] w-full max-w-2xl flex-col border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-4 py-2.5">
          <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.14em] text-[var(--ink)]">
            <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>TD-OS // INTERACTIVE SHELL</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close terminal"
            className="inline-flex h-7 w-7 items-center justify-center border border-[var(--line)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Output buffer */}
        <div
          ref={scrollRef}
          className="flex-1 space-y-1.5 overflow-y-auto p-4 font-mono text-xs leading-relaxed"
        >
          {lines.map((line) => (
            <p
              key={line.id}
              className={
                line.kind === "cmd"
                  ? "pt-2 text-[var(--ink)]"
                  : line.kind === "accent"
                  ? "text-[var(--accent)]"
                  : line.kind === "error"
                  ? "text-[var(--ink)] underline decoration-[var(--accent)]"
                  : "whitespace-pre-wrap text-[var(--ink-muted)]"
              }
            >
              {line.text}
            </p>
          ))}
        </div>

        {/* Quick commands */}
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--line)] bg-[var(--surface)]/70 px-4 py-2">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="border border-[var(--line)] bg-[var(--bg)] px-2 py-1 font-mono text-[10px] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Prompt */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[var(--line)] bg-[var(--bg)] px-4 py-3 font-mono text-xs"
        >
          <span className="shrink-0 text-[var(--accent)]">guest@td-26:~$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a command (e.g. help, projects, cat ghoul-dex)..."
            aria-label="Terminal command input"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none"
          />
        </form>
      </div>
    </div>
  );
}
