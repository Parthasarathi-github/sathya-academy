import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { BiText, BookmarkButton } from "@/components/portal/TestRunner";
import { QuickPracticeButton } from "@/components/portal/student-forms";
import { requireUser } from "@/lib/auth";
import { LETTERS, difficultyTone, parseOptions } from "@/lib/content";
import { prisma } from "@/lib/db";
import { mistakeIds } from "@/lib/learning";

export const metadata: Metadata = { title: "Revision notebook" };

const PAGE = 30;

async function Revision({ searchParams }: PageProps<"/student/revision">) {
  const user = await requireUser("STUDENT");
  const sp = await searchParams;
  const tab = sp.tab === "saved" ? "saved" : "mistakes";
  const topic = Number(sp.topic) || null;
  const course = user.course ?? "";

  const [wrongIds, savedRows] = await Promise.all([
    mistakeIds(user.id),
    prisma.bookmark.findMany({ where: { userId: user.id, question: { course } }, orderBy: { createdAt: "desc" }, select: { questionId: true } }),
  ]);
  const savedIds = savedRows.map((b) => b.questionId);
  const ids = tab === "saved" ? savedIds : wrongIds;

  const all = await prisma.question.findMany({
    where: { id: { in: ids }, course },
    include: { topic: { select: { id: true, title: true } } },
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  all.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  const topics = [...new Map(all.filter((q) => q.topic).map((q) => [q.topic!.id, q.topic!])).values()];
  const filtered = topic ? all.filter((q) => q.topicId === topic) : all;
  const list = filtered.slice(0, PAGE);
  const saved = new Set(savedIds);
  const href = (t: string, tp?: number | null) => `/student/revision?tab=${t}${tp ? `&topic=${tp}` : ""}`;

  return (
    <>
      <PageTitle title="Revision notebook" subtitle="Your wrong answers and saved questions in one place. Revise, then practise until they stick." />

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full bg-sand-200/70 p-1">
          {[
            { key: "mistakes", label: `Mistakes · ${wrongIds.length}` },
            { key: "saved", label: `Saved · ${savedIds.length}` },
          ].map((t) => (
            <Link
              key={t.key}
              href={href(t.key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.key ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900"}`}
            >
              {t.label}
            </Link>
          ))}
        </div>
        {ids.length > 0 && (
          <div className="ml-auto">
            <QuickPracticeButton source={tab} count={Math.min(20, Math.max(5, ids.length))} label={tab === "saved" ? "Practise saved" : "Practise mistakes"} />
          </div>
        )}
      </div>

      {topics.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <Link href={href(tab)} className={`rounded-full px-3 py-1 text-xs font-semibold ${!topic ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-sand-300"}`}>
            All topics
          </Link>
          {topics.map((t) => (
            <Link key={t.id} href={href(tab, t.id)} className={`rounded-full px-3 py-1 text-xs font-semibold ${topic === t.id ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-sand-300"}`}>
              {t.title}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6">
        {list.length === 0 ? (
          <EmptyState
            icon={tab === "saved" ? "bookmark" : "check"}
            text={
              tab === "saved"
                ? "Tap the bookmark icon on any question during a test or in your results to save it here."
                : "No mistakes yet. Questions you answer wrongly in tests appear here until you get them right."
            }
          >
            <Link href="/student/tests" className="text-sm font-semibold text-brand-700 hover:underline">
              Go to tests →
            </Link>
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {list.map((q) => {
              const options = parseOptions(q.options);
              return (
                <Card key={q.id}>
                  <div className="flex items-center gap-2 text-xs">
                    {q.topic && <span className="font-semibold text-ink-500">{q.topic.title}</span>}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${difficultyTone[q.difficulty] ?? ""}`}>{q.difficulty.toLowerCase()}</span>
                    <span className="ml-auto">
                      <BookmarkButton questionId={q.id} initial={saved.has(q.id)} compact />
                    </span>
                  </div>
                  <BiText en={q.textEn} ta={q.textTa} lang="both" className="mt-2 block text-sm font-semibold text-ink-900" />
                  <details className="group mt-3">
                    <summary className="cursor-pointer list-none text-xs font-semibold text-brand-700 hover:underline">
                      <span className="group-open:hidden">Show answer</span>
                      <span className="hidden group-open:inline">Hide answer</span>
                    </summary>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {options.map((o, i) => (
                        <li key={i} className={`flex gap-2 rounded-xl border px-3 py-2 text-xs ${i === q.answer ? "border-brand-400 bg-brand-50 font-semibold" : "border-sand-200"}`}>
                          <span>{LETTERS[i]}.</span>
                          <BiText en={o.en} ta={o.ta} lang="both" />
                        </li>
                      ))}
                    </ul>
                    {(q.explanationEn || q.explanationTa) && (
                      <BiText en={q.explanationEn} ta={q.explanationTa} lang="both" className="mt-2 block rounded-xl bg-sand-100/70 px-3 py-2 text-xs text-ink-700" />
                    )}
                  </details>
                </Card>
              );
            })}
            {filtered.length > PAGE && <p className="text-center text-xs text-ink-500">Showing the latest {PAGE}. Practise these to clear them from the list.</p>}
          </div>
        )}
      </div>
    </>
  );
}

export default function RevisionPage(props: PageProps<"/student/revision">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Revision {...props} />
    </Suspense>
  );
}
