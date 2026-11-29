import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteMaterial } from "@/app/content-actions";
import { Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { CourseTabs, formatDay, formatSize, selectedCourse } from "@/components/portal/admin-ui";
import { UploadMaterialForm } from "@/components/portal/content-forms";
import { AdminAction } from "@/components/portal/forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { chapterLabel } from "@/lib/syllabus";

export const metadata: Metadata = { title: "PDFs" };

async function Materials({ searchParams }: { searchParams: PageProps<"/admin/materials">["searchParams"] }) {
  await requireUser("ADMIN");
  const course = await selectedCourse(searchParams);
  const topics = await prisma.topic.findMany({
    where: { course },
    orderBy: { position: "asc" },
    include: { materials: { orderBy: { createdAt: "asc" } }, unit: { select: { title: true, subject: { select: { title: true } } } } },
  });

  return (
    <>
      <PageTitle title="PDFs" subtitle="Notes and study material. Students can read them inside the portal (no download)." />
      <CourseTabs basePath="/admin/materials" active={course} />

      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold text-ink-900">Upload a PDF</h2>
        {topics.length === 0 ? (
          <p className="text-sm text-ink-500">
            First <Link href={`/admin/topics?course=${course}`} className="font-semibold text-brand-700 underline">add a chapter</Link> for this course.
          </p>
        ) : (
          <UploadMaterialForm topics={topics.map((t) => ({ value: String(t.id), label: chapterLabel(t) }))} />
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Uploaded PDFs</h2>
        {topics.every((t) => t.materials.length === 0) ? (
          <p className="mt-4 text-sm text-ink-500">No PDFs yet.</p>
        ) : (
          topics
            .filter((t) => t.materials.length > 0)
            .map((t) => (
              <div key={t.id} className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-400">{chapterLabel(t)}</h3>
                <ul className="mt-1 divide-y divide-sand-200">
                  {t.materials.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <a href={`/api/materials/${m.id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-ink-900 hover:underline">
                          {m.title}
                        </a>
                        <p className="text-xs text-ink-500">
                          {formatSize(m.size)} · added {formatDay(m.createdAt)}
                        </p>
                      </div>
                      <div className="text-xs">
                        <AdminAction action={deleteMaterial} id={m.id} confirmText={`Delete "${m.title}"?`}>
                          Delete
                        </AdminAction>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
        )}
      </Card>
    </>
  );
}

export default function MaterialsPage({ searchParams }: PageProps<"/admin/materials">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Materials searchParams={searchParams} />
    </Suspense>
  );
}
