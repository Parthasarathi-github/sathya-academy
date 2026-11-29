import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, PageSkeleton, PageTitle, ProgressBar, SectionTitle, StatCard } from "@/components/portal/PortalShell";
import { formatDate } from "@/components/portal/admin-ui";
import { studyStreak } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { marks } from "@/lib/content";
import { topicAccuracy } from "@/lib/learning";
import { attemptPercent, studentStats } from "@/lib/progress";
import { chapterProgress, courseSyllabus, sumProgress, testScopeLabel } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Progress" };

/** Simple SVG line of the last scores (oldest → newest). */
function Trend({ points }: { points: { pct: number; label: string }[] }) {
  if (points.length < 2) return <p className="text-sm text-ink-500">Take at least two tests to see your score trend.</p>;
  const w = 320;
  const h = 120;
  const x = (i: number) => (i / (points.length - 1)) * (w - 20) + 10;
  const y = (p: number) => h - 10 - (Math.max(0, Math.min(100, p)) / 100) * (h - 20);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-36 w-full" role="img" aria-label="Score trend">
      {[25, 50, 75].map((g) => (
        <line key={g} x1="10" x2={w - 10} y1={y(g)} y2={y(g)} className="stroke-sand-200" strokeDasharray="3 4" />
      ))}
      <path d={`${d} L${x(points.length - 1)},${h - 10} L10,${h - 10} Z`} className="fill-brand-500/10" />
      <path d={d} className="fill-none stroke-brand-500" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.pct)} r="3.5" className="fill-white stroke-brand-600" strokeWidth="2">
          <title>{`${p.label}: ${p.pct}%`}</title>
        </circle>
      ))}
    </svg>
  );
}

async function Progress() {
  const user = await requireUser("STUDENT");
  const course = user.course ?? "";
  const [stats, syllabus, progress, accuracy, streak] = await Promise.all([
    studentStats(user.id, user.course),
    courseSyllabus(course),
    chapterProgress(user.id, course),
    topicAccuracy(user.id),
    studyStreak(user.id),
  ]);
  const trend = stats.attempts
    .slice(0, 12)
    .reverse()
    .map((a) => ({ pct: attemptPercent(a, a.test.marksPerQ), label: a.test.title }));
  const subjects = syllabus
    .map((s) => ({ id: s.id, title: s.title, ...sumProgress(progress, s.units.flatMap((u) => u.chapters.map((c) => c.id))) }))
    .filter((s) => s.total > 0);

  return (
    <>
      <PageTitle title="My progress" subtitle="Syllabus completion, test scores, strong and weak chapters." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Course completion" value={`${stats.completion}%`} icon="chart" hint={`${stats.videosDone}/${stats.videosTotal} classes`} />
        <StatCard label="Average score" value={stats.avg === null ? "—" : `${stats.avg}%`} icon="target" hint={`${stats.testsTaken} tests`} />
        <StatCard label="Accuracy" value={stats.accuracy === null ? "—" : `${stats.accuracy}%`} icon="check" hint={`${stats.questionsSolved} answered`} />
        <StatCard label="Study streak" value={`${streak.current} 🔥`} icon="flame" hint={`Best ${streak.best} · ${streak.totalDays} days total`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Score trend</SectionTitle>
          <Trend points={trend} />
        </Card>

        <Card>
          <SectionTitle
            action={
              accuracy.length > 0 && (
                <Link href="/student/revision" className="text-sm font-semibold text-brand-700 hover:underline">
                  Revise mistakes
                </Link>
              )
            }
          >
            Chapter strength
          </SectionTitle>
          {accuracy.length === 0 ? (
            <p className="text-sm text-ink-500">Answer questions in tests to see which topics are strong and which need work.</p>
          ) : (
            <ul className="space-y-4">
              {accuracy.map((t) => (
                <li key={t.topicId}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-ink-800">
                      {t.title}
                      {t.subject && <span className="text-xs font-normal text-ink-400"> · {t.subject}</span>}
                    </span>
                    <span className="text-ink-500">
                      {t.correct}/{t.attempted} · <b className={t.accuracy < 40 ? "text-red-600" : t.accuracy < 70 ? "text-gold-600" : "text-brand-700"}>{t.accuracy}%</b>
                    </span>
                  </div>
                  <ProgressBar value={t.accuracy} label={t.title} tone={t.accuracy < 40 ? "red" : t.accuracy < 70 ? "gold" : "brand"} className="mt-1.5" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <SectionTitle
            action={
              <Link href="/student/learn" className="text-sm font-semibold text-brand-700 hover:underline">
                Continue learning
              </Link>
            }
          >
            Syllabus by subject
          </SectionTitle>
          {subjects.length === 0 ? (
            <p className="text-sm text-ink-500">No lessons yet.</p>
          ) : (
            <ul className="space-y-4">
              {subjects.map((s) => (
                <li key={s.id}>
                  <Link href={`/student/learn/subject/${s.id}`} className="group block">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-ink-800 group-hover:text-brand-700">{s.title}</span>
                      <span className="text-ink-500">
                        {s.done}/{s.total} steps · <b className="text-ink-800">{s.percent}%</b>
                      </span>
                    </div>
                    <ProgressBar value={s.percent} label={s.title} className="mt-1.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <SectionTitle>Test history</SectionTitle>
          {stats.attempts.length === 0 ? (
            <EmptyState icon="clipboard" text="No tests taken yet.">
              <Link href="/student/tests" className="text-sm font-semibold text-brand-700 hover:underline">
                Take a test →
              </Link>
            </EmptyState>
          ) : (
            <ul className="divide-y divide-sand-200">
              {stats.attempts.slice(0, 20).map((a) => (
                <li key={a.id}>
                  <Link href={`/student/tests/result/${a.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-900">{a.test.title}</span>
                      <span className="block text-xs text-ink-500">
                        {a.test.ownerId ? "My practice" : testScopeLabel(a.test)} · {a.submittedAt && formatDate(a.submittedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-ink-900">
                      {marks(a.score ?? 0)}/{marks(a.total * a.test.marksPerQ)}{" "}
                      <span className="text-xs text-ink-500">({attemptPercent(a, a.test.marksPerQ)}%)</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Progress />
    </Suspense>
  );
}
