import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { startAttempt } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { percent } from "@/lib/content";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Tests" };

async function Tests() {
  const user = await requireUser("STUDENT");
  const tests = await prisma.test.findMany({
    where: { course: user.course ?? "", published: true },
    orderBy: { createdAt: "desc" },
    include: {
      topic: true,
      _count: { select: { questions: true } },
      attempts: { where: { userId: user.id }, orderBy: { startedAt: "desc" } },
    },
  });

  return (
    <>
      <PageTitle title="Tests" subtitle="Timed exams and practice sets for your course." />
      {tests.length === 0 ? (
        <Card className="py-12 text-center">
          <Icon name="clipboard" className="mx-auto h-8 w-8 text-gold-500" />
          <p className="mt-3 text-sm text-ink-500">No tests yet. They will appear here when the academy publishes them.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tests.map((t) => {
            const done = t.attempts.filter((a) => a.submittedAt);
            const best = done.length ? Math.max(...done.map((a) => percent(a.score ?? 0, a.total))) : null;
            const open = t.attempts.find((a) => !a.submittedAt);
            return (
              <Card key={t.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.mode === "EXAM" ? "bg-ink-900 text-white" : "bg-gold-100 text-gold-600"}`}>
                    {t.mode === "EXAM" ? `Timed · ${t.durationMin} min` : "Practice"}
                  </span>
                  {best !== null && <span className="text-xs font-semibold text-brand-700">Best {best}%</span>}
                </div>
                <h2 className="mt-3 font-display text-lg font-semibold text-ink-900">{t.title}</h2>
                <p className="text-xs text-ink-500">
                  {t._count.questions} questions · {t.topic?.title ?? "All topics"}
                  {done.length > 0 && ` · attempted ${done.length}×`}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <form action={startAttempt}>
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" className={buttonClass(open ? "gold" : "ink", "px-5 py-2.5")}>
                      {open ? "Resume" : done.length ? "Try again" : "Start"}
                    </button>
                  </form>
                  {done[0] && (
                    <Link href={`/student/tests/result/${done[0].id}`} className="text-sm font-semibold text-brand-700 hover:underline">
                      Last result
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Tests />
    </Suspense>
  );
}
