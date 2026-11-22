import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteTest, toggleTestPublished } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, formatDay, selectedCourse } from "@/components/portal/admin-ui";
import { CreateTestForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { requireUser } from "@/lib/auth";
import { percent } from "@/lib/content";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Tests" };

async function Tests({ searchParams }: { searchParams: PageProps<"/admin/tests">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const [topics, tests] = await Promise.all([
    prisma.topic.findMany({ where: { course }, orderBy: { position: "asc" } }),
    prisma.test.findMany({
      where: { course },
      orderBy: { createdAt: "desc" },
      include: {
        topic: true,
        _count: { select: { questions: true } },
        attempts: { where: { submittedAt: { not: null } }, select: { score: true, total: true, userId: true } },
      },
    }),
  ]);

  return (
    <>
      <PageTitle title="Tests" subtitle="Pick questions from the bank. Students only see a test after you publish it." />
      <CourseTabs basePath="/admin/tests" active={course} />

      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Create a test</h2>
        <CreateTestForm course={course} topics={topics.map((t) => ({ value: String(t.id), label: t.title }))} />
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Tests ({tests.length})</h2>
        {tests.length === 0 ? (
          <p className="mt-4 text-sm text-ink-500">No tests yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-sand-200">
            {tests.map((t) => {
              const students = new Set(t.attempts.map((a) => a.userId)).size;
              const avg = t.attempts.length
                ? Math.round(t.attempts.reduce((s, a) => s + percent(a.score ?? 0, a.total), 0) / t.attempts.length)
                : null;
              return (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                      {t.title}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${t.published ? "bg-brand-50 text-brand-700" : "bg-sand-100 text-ink-500"}`}>
                        {t.published ? "Published" : "Draft"}
                      </span>
                    </p>
                    <p className="text-xs text-ink-500">
                      {t.mode === "EXAM" ? `Timed · ${t.durationMin} min` : "Practice"} · {t._count.questions} questions · {t.topic?.title ?? "All topics"} ·{" "}
                      {formatDay(t.createdAt)}
                    </p>
                    <p className="text-xs text-ink-400">
                      {students} student(s) attempted{avg !== null && ` · average ${avg}%`}
                    </p>
                  </div>
                  <div className="flex gap-4 text-xs">
                    <AdminAction action={toggleTestPublished} id={t.id}>
                      {t.published ? "Unpublish" : "Publish"}
                    </AdminAction>
                    <AdminAction action={deleteTest} id={t.id} confirmText={`Delete "${t.title}" and all its results?`}>
                      Delete
                    </AdminAction>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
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
