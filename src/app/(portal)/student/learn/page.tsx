import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { LiveClasses } from "@/components/portal/LiveClasses";
import { Card, EmptyState, PageSkeleton, PageTitle, ProgressBar } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { chapterProgress, courseSyllabus, nextLesson, sumProgress } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Learn" };

async function Learn() {
  const user = await requireUser("STUDENT");
  const course = user.course ?? "";
  const [subjects, progress, next] = await Promise.all([courseSyllabus(course), chapterProgress(user.id, course), nextLesson(user.id, course)]);
  const regular = subjects.filter((s) => s.kind === "REGULAR");
  const ca = subjects.filter((s) => s.kind === "CURRENT_AFFAIRS");
  const chapterIds = (s: (typeof subjects)[number]) => s.units.flatMap((u) => u.chapters.map((c) => c.id));
  const overall = sumProgress(progress, regular.flatMap(chapterIds));

  return (
    <>
      <PageTitle title="Learn" subtitle="Your full syllabus — subject by subject, chapter by chapter." />
      <LiveClasses course={user.course} />

      {regular.length === 0 && ca.length === 0 ? (
        <EmptyState icon="book" text="Your syllabus will appear here once classes begin." />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Card tone="dark" className="relative overflow-hidden">
              <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl" />
              <p className="relative text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">
                {next ? "Continue where you left off" : "Syllabus"}
              </p>
              <h2 className="relative mt-3 font-display text-2xl font-semibold">{next ? next.title : overall.total ? "Everything done so far 🎉" : "Lessons are on the way"}</h2>
              {next && <p className="relative mt-1 text-sm text-white/60">{next.label}</p>}
              {next && (
                <Link
                  href={`/student/learn/chapter/${next.id}`}
                  className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-sm font-semibold text-ink-950"
                >
                  <Icon name="play" className="h-4 w-4" /> Open chapter ({next.progress.done}/{next.progress.total} steps)
                </Link>
              )}
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-400">Syllabus completed</p>
              <p className="mt-2 font-display text-4xl font-semibold text-ink-900">{overall.percent}%</p>
              <ProgressBar value={overall.percent} label="Syllabus completed" className="mt-3" />
              <p className="mt-3 text-xs text-ink-500">
                {overall.done} of {overall.total} lesson steps — classes watched, notes read and chapter tests taken.
              </p>
            </Card>
          </div>

          <h2 className="mb-3 mt-8 font-display text-lg font-semibold text-ink-900">Subjects</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {regular.map((s, i) => {
              const p = sumProgress(progress, chapterIds(s));
              const chapters = s.units.reduce((n, u) => n + u.chapters.length, 0);
              return (
                <Link key={s.id} href={`/student/learn/subject/${s.id}`} className="group rounded-3xl border border-sand-200 bg-white p-5 shadow-soft transition hover:border-ink-300">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 font-display text-lg font-semibold text-brand-700">{i + 1}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.percent === 100 ? "bg-brand-500 text-white" : "bg-sand-100 text-ink-600"}`}>
                      {p.percent}%
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-ink-900 group-hover:text-brand-700">{s.title}</h3>
                  <p className="text-xs text-ink-500">
                    {s.units.length} unit{s.units.length === 1 ? "" : "s"} · {chapters} chapter{chapters === 1 ? "" : "s"}
                  </p>
                  <ProgressBar value={p.percent} label={`${s.title} progress`} className="mt-4" />
                </Link>
              );
            })}
          </div>

          {ca.length > 0 && (
            <Link
              href="/student/current-affairs"
              className="mt-6 flex items-center gap-4 rounded-3xl border border-gold-200 bg-gold-50 p-5 transition hover:border-gold-400"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-400 text-ink-950">
                <Icon name="newspaper" className="h-5 w-5" />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg font-semibold text-ink-900">Current affairs</span>
                <span className="block text-xs text-ink-600">Monthly notes and quizzes</span>
              </span>
              <Icon name="arrowRight" className="h-5 w-5 text-ink-500" />
            </Link>
          )}

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <Link href="/student/plan" className="font-semibold text-brand-700 hover:underline">
              Study plan →
            </Link>
            <Link href="/student/videos" className="font-semibold text-brand-700 hover:underline">
              All recorded classes →
            </Link>
            <Link href="/student/materials" className="font-semibold text-brand-700 hover:underline">
              All PDFs →
            </Link>
          </div>
        </>
      )}
    </>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Learn />
    </Suspense>
  );
}
