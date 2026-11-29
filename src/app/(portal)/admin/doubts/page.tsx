import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteDoubt } from "@/app/admin-actions";
import { AnswerDoubtForm } from "@/components/portal/admin-forms";
import { courseName, formatDate } from "@/components/portal/admin-ui";
import { AdminAction } from "@/components/portal/forms";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Doubts" };

async function Doubts({ searchParams }: { searchParams: PageProps<"/admin/doubts">["searchParams"] }) {
  await requireUser("ADMIN");
  const tab = (await searchParams).tab === "answered" ? "answered" : "open";
  const [doubts, openCount] = await Promise.all([
    prisma.doubt.findMany({
      where: tab === "open" ? { answeredAt: null } : { answeredAt: { not: null } },
      orderBy: tab === "open" ? { createdAt: "asc" } : { answeredAt: "desc" },
      take: 50,
      include: { user: { select: { id: true, name: true } }, video: { select: { id: true, title: true } } },
    }),
    prisma.doubt.count({ where: { answeredAt: null } }),
  ]);

  return (
    <>
      <PageTitle title="Doubts" subtitle="Questions students asked from classes. Replies show on their Doubts page and dashboard." />
      <div className="mb-4 flex gap-2">
        {[
          { key: "open", label: `Open (${openCount})` },
          { key: "answered", label: "Answered" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "open" ? "/admin/doubts" : "/admin/doubts?tab=answered"}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t.key ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {doubts.length === 0 ? (
        <Card>
          <EmptyState icon="chat" text={tab === "open" ? "All caught up — no open doubts." : "No answered doubts yet."} />
        </Card>
      ) : (
        <div className="space-y-4">
          {doubts.map((d) => (
            <Card key={d.id}>
              <p className="text-xs text-ink-400">
                <Link href={`/admin/students/${d.user.id}`} className="font-semibold text-ink-700 hover:text-brand-700">
                  {d.user.name}
                </Link>{" "}
                · {courseName(d.course)} · {formatDate(d.createdAt)}
                {d.video && ` · Class: ${d.video.title}`}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm font-medium text-ink-900">{d.question}</p>
              <div className="mt-4">
                <AnswerDoubtForm id={d.id} answer={d.answer} />
              </div>
              <div className="mt-2 text-right text-xs">
                <AdminAction action={deleteDoubt} id={d.id} confirmText="Delete this doubt?">
                  Delete
                </AdminAction>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

export default function DoubtsPage({ searchParams }: PageProps<"/admin/doubts">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Doubts searchParams={searchParams} />
    </Suspense>
  );
}
