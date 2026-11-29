import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { BackLink, Card, PageSkeleton, ProgressBar } from "@/components/portal/PortalShell";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { chapterProgress, sumProgress } from "@/lib/syllabus";

export const metadata: Metadata = { title: "Subject" };

async function Subject({ params }: { params: PageProps<"/student/learn/subject/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const course = user.course ?? "";
  const subject = Number.isInteger(id)
    ? await prisma.subject.findFirst({
        where: { id, course },
        include: {
          units: { orderBy: { position: "asc" }, include: { chapters: { orderBy: { position: "asc" }, select: { id: true, title: true } } } },
          tests: {
            where: { published: true, ownerId: null },
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              title: true,
              _count: { select: { questions: true } },
              attempts: { where: { userId: user.id, submittedAt: { not: null } }, select: { id: true }, take: 1 },
            },
          },
        },
      })
    : null;
  if (!subject) notFound();

  const progress = await chapterProgress(user.id, course);
  const all = subject.units.flatMap((u) => u.chapters.map((c) => c.id));
  const total = sumProgress(progress, all);
  const numbers = new Map(subject.units.flatMap((u) => u.chapters).map((c, i) => [c.id, i + 1]));

  return (
    <>
      <BackLink href="/student/learn">All subjects</BackLink>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">Subject</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{subject.title}</h1>
          <p className="mt-1 text-sm text-ink-500">
            {subject.units.length} units · {all.length} chapters
          </p>
        </div>
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-xs text-ink-500">
            <span>Completed</span>
            <span className="font-semibold text-ink-800">{total.percent}%</span>
          </div>
          <ProgressBar value={total.percent} label="Subject completed" className="mt-1.5" />
        </div>
      </div>

      <div className="space-y-5">
        {subject.units.map((u, ui) => {
          const up = sumProgress(progress, u.chapters.map((c) => c.id));
          return (
            <Card key={u.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink-900">
                  <span className="text-ink-400">Unit {ui + 1} · </span>
                  {u.title}
                </h2>
                <span className="text-xs text-ink-500">{up.percent}% done</span>
              </div>
              {u.chapters.length === 0 ? (
                <p className="mt-3 text-sm text-ink-500">Chapters coming soon.</p>
              ) : (
                <ul className="mt-3 divide-y divide-sand-200">
                  {u.chapters.map((c) => {
                    const p = progress.get(c.id);
                    const complete = !!p && p.total > 0 && p.done === p.total;
                    const empty = !p || p.total === 0;
                    return (
                      <li key={c.id}>
                        <Link href={`/student/learn/chapter/${c.id}`} className="group flex items-center gap-4 py-3">
                          <span
                            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-semibold ${complete ? "bg-brand-500 text-white" : p && p.done > 0 ? "bg-gold-100 text-gold-600" : "bg-sand-100 text-ink-500"}`}
                          >
                            {complete ? <Icon name="check" className="h-5 w-5" /> : numbers.get(c.id)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-ink-900 group-hover:text-brand-700">{c.title}</span>
                            <span className="block text-xs text-ink-500">
                              {empty
                                ? "Coming soon"
                                : [
                                    p.videos.total && `${p.videos.done}/${p.videos.total} classes`,
                                    p.pdfs.total && `${p.pdfs.done}/${p.pdfs.total} notes`,
                                    p.tests.total && `${p.tests.done}/${p.tests.total} tests`,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </span>
                          </span>
                          {!empty && <span className="text-xs font-semibold text-ink-500">{p.percent}%</span>}
                          <Icon name="arrowRight" className="h-4 w-4 text-ink-300 transition group-hover:translate-x-1 group-hover:text-ink-900" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          );
        })}
      </div>

      {subject.tests.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-semibold text-ink-900">Subject tests</h2>
          <p className="text-xs text-ink-500">Take these after finishing the chapters above.</p>
          <ul className="mt-3 divide-y divide-sand-200">
            {subject.tests.map((t) => (
              <li key={t.id}>
                <Link href={`/student/tests/${t.id}`} className="group flex items-center gap-3 py-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${t.attempts.length ? "bg-brand-500 text-white" : "bg-gold-50 text-gold-600"}`}>
                    <Icon name={t.attempts.length ? "check" : "clipboard"} className="h-5 w-5" />
                  </span>
                  <span className="flex-1 text-sm font-semibold text-ink-900">{t.title}</span>
                  <span className="text-xs text-ink-500">{t._count.questions} Qs</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

export default function SubjectPage({ params }: PageProps<"/student/learn/subject/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Subject params={params} />
    </Suspense>
  );
}
