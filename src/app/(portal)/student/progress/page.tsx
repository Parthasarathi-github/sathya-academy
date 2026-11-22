import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageSkeleton, PageTitle, StatCard } from "@/components/portal/PortalShell";
import { formatDate } from "@/components/portal/admin-ui";
import { requireUser } from "@/lib/auth";
import { percent } from "@/lib/content";
import { prisma } from "@/lib/db";
import { studentStats } from "@/lib/progress";

export const metadata: Metadata = { title: "Progress" };

async function Progress() {
  const user = await requireUser("STUDENT");
  const [stats, topics] = await Promise.all([
    studentStats(user.id, user.course),
    prisma.topic.findMany({
      where: { course: user.course ?? "", videos: { some: {} } },
      orderBy: { position: "asc" },
      include: { videos: { select: { views: { where: { userId: user.id, completed: true }, select: { videoId: true } } } } },
    }),
  ]);

  return (
    <>
      <PageTitle title="My progress" subtitle="Classes completed and test scores." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Classes completed" value={`${stats.videosDone}/${stats.videosTotal}`} icon="play" />
        <StatCard label="Course completion" value={`${stats.completion}%`} icon="chart" />
        <StatCard label="Tests taken" value={stats.testsTaken} icon="clipboard" />
        <StatCard label="Average score" value={stats.avg === null ? "—" : `${stats.avg}%`} icon="target" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold text-ink-900">Classes by topic</h2>
          {topics.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">No classes yet.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {topics.map((t) => {
                const done = t.videos.filter((v) => v.views.length > 0).length;
                const p = percent(done, t.videos.length);
                return (
                  <li key={t.id}>
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-ink-900">{t.title}</span>
                      <span className="text-ink-500">
                        {done}/{t.videos.length}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand-200" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={t.title}>
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${p}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-ink-900">Test history</h2>
          {stats.attempts.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">
              No tests taken yet. <Link href="/student/tests" className="font-semibold text-brand-700 underline">Take a test</Link>
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-sand-200">
              {stats.attempts.slice(0, 20).map((a) => (
                <li key={a.id}>
                  <Link href={`/student/tests/result/${a.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink-900">{a.test.title}</span>
                      <span className="block text-xs text-ink-500">
                        {a.test.mode === "EXAM" ? "Timed" : "Practice"} · {a.submittedAt && formatDate(a.submittedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-ink-900">
                      {a.score}/{a.total} <span className="text-xs text-ink-500">({percent(a.score ?? 0, a.total)}%)</span>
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
