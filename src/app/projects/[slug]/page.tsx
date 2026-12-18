import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { getProjectBySlug, PROJECTS } from "@/data/projects";
import { PROFILE } from "@/data/profile";
import { ReactiveImage } from "@/components/ReactiveImage";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectCaseStudyPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const currentIdx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const nextProject = PROJECTS[(currentIdx + 1) % PROJECTS.length];

  return (
    <article className="min-h-screen pt-14">
      <div className="mx-auto max-w-[1440px] border-x border-[var(--line)]">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] bg-[var(--surface)] px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.14em] sm:px-10">
          <Link
            href="/#work"
            className="link-underline inline-flex items-center gap-2 text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Work Index</span>
          </Link>
          <span className="text-[var(--accent)]">
            DOSSIER № {project.index} // {project.year}
          </span>
        </div>

        {/* Header */}
        <header className="grid border-b border-[var(--line)] lg:grid-cols-12">
          <div className="border-b border-[var(--line)] p-6 sm:p-10 lg:col-span-8 lg:border-r lg:border-b-0 lg:p-12">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              {project.category} ·{" "}
              <span className="text-[var(--accent)]">{project.status}</span>
            </p>
            <h1 className="mt-4 font-display text-5xl font-medium uppercase tracking-tight text-[var(--ink)] sm:text-7xl lg:text-8xl">
              {project.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
              {project.subtitle}
            </p>
          </div>

          <div className="flex flex-col justify-between bg-[var(--surface)]/50 p-6 sm:p-10 lg:col-span-4 lg:p-12">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Stack Specification
              </p>
              <p className="mt-2 font-mono text-xs uppercase tracking-[0.1em] text-[var(--ink)]">
                {project.stack.join(" / ")}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-2.5">
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex items-center gap-2 bg-[var(--ink)] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#030304] hover:bg-[var(--accent)]"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Repository</span>
                </a>
              ) : (
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex items-center gap-2 border border-[var(--line-strong)] bg-[var(--bg)] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>@{PROFILE.githubHandle}</span>
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex items-center gap-1.5 border border-[var(--line-strong)] bg-[var(--bg)] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </header>

        {/* Full-bleed Cover Figure */}
        <div className="relative aspect-[16/8.5] overflow-hidden border-b border-[var(--line)] bg-[var(--bg)]">
          <Image
            src={project.image}
            alt={project.imageAlt}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          <ReactiveImage src={project.image} effect={project.effect} />
          <span className="pointer-events-none absolute right-5 bottom-5 border border-[var(--line-strong)] bg-[#030304]/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink)]">
            FIG.{project.index} // {project.effect} · CLICK TO PULSE
          </span>
        </div>

        {/* Language Telemetry (if present) */}
        {project.languages && (
          <div className="border-b border-[var(--line)] bg-[var(--surface)]/60 px-6 py-6 sm:px-10 lg:px-12">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              <span>Codebase Language Breakdown</span>
              <span>Verified GitHub Metrics</span>
            </div>
            <div className="mt-3 flex h-2 w-full overflow-hidden bg-[var(--bg)]">
              {project.languages.map((lang) => (
                <div
                  key={lang.name}
                  style={{
                    width: `${lang.percent}%`,
                    backgroundColor: lang.color,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-xs text-[var(--ink-muted)]">
              {project.languages.map((lang) => (
                <span key={lang.name} className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5"
                    style={{ backgroundColor: lang.color }}
                    aria-hidden="true"
                  />
                  <span className="text-[var(--ink)]">{lang.name}</span>
                  <span>{lang.percent}%</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Dossier Sections */}
        <div className="divide-y divide-[var(--line)]">
          <section className="grid gap-4 px-6 py-10 sm:px-10 md:grid-cols-12 lg:px-12 lg:py-14">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              01 // Overview
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink)]/90 md:col-span-8 md:text-lg">
              {project.caseStudy.overview}
            </p>
          </section>

          <section className="grid gap-4 px-6 py-10 sm:px-10 md:grid-cols-12 lg:px-12 lg:py-14">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              02 // The Challenge
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-muted)] md:col-span-8">
              {project.caseStudy.challenge}
            </p>
          </section>

          <section className="grid gap-4 px-6 py-10 sm:px-10 md:grid-cols-12 lg:px-12 lg:py-14">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              03 // Engineering Solution
            </h2>
            <div className="space-y-6 md:col-span-8">
              <p className="text-base leading-relaxed text-[var(--ink)]/90">
                {project.caseStudy.solution}
              </p>
              <ul className="divide-y divide-[var(--line)] border border-[var(--line)] bg-[var(--surface)]/70 font-mono text-xs">
                {project.caseStudy.architecture.map((point, idx) => (
                  <li key={point} className="flex items-start gap-4 p-4">
                    <span className="text-[var(--accent)]">0{idx + 1}</span>
                    <span className="font-sans text-sm text-[var(--ink)]/90">
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="grid gap-4 px-6 py-10 sm:px-10 md:grid-cols-12 lg:px-12 lg:py-14">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] md:col-span-4">
              04 // Key Takeaways
            </h2>
            <ul className="space-y-3 text-base text-[var(--ink-muted)] md:col-span-8">
              {project.caseStudy.learnings.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span
                    className="mt-2.5 h-1 w-2.5 shrink-0 bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Next Project */}
        <Link
          href={`/projects/${nextProject.slug}`}
          className="group flex items-center justify-between border-t border-[var(--line)] bg-[var(--surface)]/60 px-6 py-10 transition-colors hover:bg-[var(--surface)] sm:px-10 lg:px-12"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              NEXT DOSSIER // № {nextProject.index}
            </p>
            <h3 className="mt-2 font-display text-3xl font-medium uppercase text-[var(--ink)] transition-colors group-hover:text-[var(--accent)] sm:text-5xl">
              {nextProject.title}
            </h3>
          </div>
          <ArrowRight
            className="h-6 w-6 text-[var(--ink-muted)] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:text-[var(--accent)]"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
