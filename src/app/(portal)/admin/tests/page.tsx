import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, formatDate, formatDay, selectedCourse } from "@/components/portal/admin-ui";
import { CreateTestForm } from "@/components/portal/admin-forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { attemptPercent } from "@/lib/progress";
import { chapterOptions, subjectOptions, testScopeLabel } from "@/lib/syllabus";
import { testStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Tests" };

const STATUS_STYLE = {
  DRAFT: "bg-sand-100 text-ink-500",
  UPCOMING: "bg-brand-50 text-brand-700",
  OPEN: "bg-brand-500 text-white",
  CLOSED: "bg-sand-200 text-ink-500",
} as const;

async function Tests({ searchParams }: { searchParams: PageProps<"/admin/tests">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [chapters, subjects, tests] = await Promise.all([
    chapterOptions(course),
    subjectOptions(course),
    prisma.test.findMany({
      where: { course, ownerId: null },
      orderBy: { createdAt: "desc" },
      include: {
        topic: true,
        subject: true,
        _count: { select: { questions: true } },
        attempts: { where: { submittedAt: { not: null } }, select: { score: true, total: true, userId: true } },
      },
    }),
  ]);

  return (
    <>
      <PageTitle title="Tests" subtitle="Chapter tests, subject tests, full mocks and previous-year papers — all built from the question bank. Students only see a test after you publish it." />
      <CourseTabs basePath="/admin/tests" active={course} />

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Tests ({tests.length})</h2>
        {tests.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon="clipboard" text="No tests yet. Create your first one below." />
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-sand-200">
            {tests.map((t) => {
              const students = new Set(t.attempts.map((a) => a.userId)).size;
              const avg = t.attempts.length ? Math.round(t.attempts.reduce((s, a) => s + attemptPercent(a, t.marksPerQ), 0) / t.attempts.length) : null;
              const status = t.published ? testStatus(t) : "DRAFT";
              return (
                <li key={t.id}>
                  <Link href={`/admin/tests/${t.id}`} className="group flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900 group-hover:text-brand-700">
                        {t.title}
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${STATUS_STYLE[status]}`}>{status.toLowerCase()}</span>
                      </p>
                      <p className="text-xs text-ink-500">
                        {t.mode === "EXAM" ? `Timed · ${t.durationMin} min` : "Practice"} · {t._count.questions} Qs · {testScopeLabel(t)}
                        {t.negative > 0 && ` · −${t.negative}`} · created {formatDay(t.createdAt)}
                        {t.closesAt && ` · closes ${formatDate(t.closesAt)}`}
                      </p>
                    </div>
                    <div className="text-right text-xs text-ink-500">
                      <p className="font-semibold text-ink-800">{students} student(s)</p>
                      {avg !== null && <p>avg {avg}%</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Create a test</h2>
        <CreateTestForm course={course} choices={{ chapters, subjects }} />
      </Card>
    </>
  );
}

export default function TestsPage({ searchParams }: PageProps<"/admin/tests">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Tests searchParams={searchParams} />
    </Suspense>
  );
}
