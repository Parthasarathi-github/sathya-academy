import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, PageSkeleton, PageTitle, SectionTitle } from "@/components/portal/PortalShell";
import { formatDate } from "@/components/portal/admin-ui";
import { DoubtForm } from "@/components/portal/student-forms";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Doubts" };

async function Doubts() {
  const user = await requireUser("STUDENT");
  const [doubts, videos] = await Promise.all([
    prisma.doubt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { video: { select: { id: true, title: true } } },
    }),
    prisma.video.findMany({ where: { topic: { course: user.course ?? "" } }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, title: true } }),
  ]);
  const waiting = doubts.filter((d) => !d.answeredAt).length;

  return (
    <>
      <PageTitle title="Ask a doubt" subtitle="Stuck on something? Ask your teacher. Replies appear here — usually within a day." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-start">
        <Card className="lg:sticky lg:top-24">
          <SectionTitle>New doubt</SectionTitle>
          <DoubtForm videos={videos.map((v) => ({ value: String(v.id), label: v.title }))} />
        </Card>

        <section>
          <SectionTitle>
            My doubts {waiting > 0 && <span className="ml-2 rounded-full bg-gold-100 px-2.5 py-0.5 align-middle text-xs font-semibold text-gold-600">{waiting} waiting</span>}
          </SectionTitle>
          {doubts.length === 0 ? (
            <EmptyState icon="chat" text="You have not asked anything yet. No question is too small!" />
          ) : (
            <div className="space-y-4">
              {doubts.map((d) => (
                <Card key={d.id}>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-400">
                    <span>{formatDate(d.createdAt)}</span>
                    {d.video && (
                      <Link href={`/student/videos/${d.video.id}`} className="font-semibold text-brand-700 hover:underline">
                        · {d.video.title}
                      </Link>
                    )}
                    <span className={`ml-auto rounded-full px-2.5 py-0.5 font-semibold ${d.answeredAt ? "bg-brand-50 text-brand-700" : "bg-gold-100 text-gold-600"}`}>
                      {d.answeredAt ? "Answered" : "Waiting"}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm font-medium text-ink-900">{d.question}</p>
                  {d.answeredAt && (
                    <div className="mt-3 rounded-2xl bg-brand-50/70 px-4 py-3">
                      <p className="text-xs font-semibold text-brand-700">Teacher · {formatDate(d.answeredAt)}</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-800">{d.answer}</p>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export default function DoubtsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Doubts />
    </Suspense>
  );
}
