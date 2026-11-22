import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteTopic, moveTopic } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, selectedCourse } from "@/components/portal/admin-ui";
import { RenameTopicButton, TopicForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Topics" };

async function Topics({ searchParams }: { searchParams: PageProps<"/admin/topics">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const topics = await prisma.topic.findMany({
    where: { course },
    orderBy: { position: "asc" },
    include: { _count: { select: { videos: true, materials: true, questions: true } } },
  });

  return (
    <>
      <PageTitle title="Topics" subtitle="Split each course into topics. Classes, PDFs and questions are added under a topic." />
      <CourseTabs basePath="/admin/topics" active={course} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card className="h-fit">
          <h2 className="mb-4 font-display text-lg font-semibold text-ink-900">Add a topic</h2>
          <TopicForm course={course} />
          <p className="mt-4 text-xs text-ink-400">Tip: start with dummy names like “Week 1”, and rename later.</p>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold text-ink-900">Topics in order ({topics.length})</h2>
          {topics.length === 0 ? (
            <p className="mt-4 text-sm text-ink-500">No topics yet for this course.</p>
          ) : (
            <ol className="mt-2 divide-y divide-sand-200">
              {topics.map((t, i) => {
                const used = t._count.videos + t._count.materials;
                return (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-900">
                        {i + 1}. {t.title}
                      </p>
                      <p className="text-xs text-ink-500">
                        {t._count.videos} classes · {t._count.materials} PDFs · {t._count.questions} questions
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {i > 0 && (
                        <AdminAction action={moveTopic} id={t.id} extra={{ dir: "up" }}>
                          ↑ Up
                        </AdminAction>
                      )}
                      {i < topics.length - 1 && (
                        <AdminAction action={moveTopic} id={t.id} extra={{ dir: "down" }}>
                          ↓ Down
                        </AdminAction>
                      )}
                      <RenameTopicButton id={t.id} title={t.title} />
                      {used === 0 && (
                        <AdminAction action={deleteTopic} id={t.id} confirmText={`Delete topic "${t.title}"?`}>
                          Delete
                        </AdminAction>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}

export default function TopicsPage({ searchParams }: PageProps<"/admin/topics">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Topics searchParams={searchParams} />
    </Suspense>
  );
}
