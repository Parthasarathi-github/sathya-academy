import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, PageSkeleton, StatCard } from "@/components/portal/PortalShell";
import { BiText } from "@/components/portal/TestRunner";
import { requireUser } from "@/lib/auth";
import { LETTERS, parseAnswers, parseOptions, percent } from "@/lib/content";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Result" };

async function Result({ params }: { params: PageProps<"/student/tests/result/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const attempt = Number.isInteger(id)
    ? await prisma.attempt.findFirst({
        where: { id, userId: user.id, submittedAt: { not: null } },
        include: { test: { include: { questions: { orderBy: { position: "asc" }, include: { question: true } } } } },
      })
    : null;
  if (!attempt) notFound();

  const answers = parseAnswers(attempt.answers);
  const score = attempt.score ?? 0;
  const wrong = Object.keys(answers).length - score;
  const minutes = Math.max(1, Math.round(((attempt.submittedAt?.getTime() ?? 0) - attempt.startedAt.getTime()) / 60_000));

  return (
    <>
      <Link href="/student/tests" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        ← All tests
      </Link>
      <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{attempt.test.title}</h1>
      <p className="mt-1 text-sm text-ink-500">Your result and the correct answers.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Score" value={`${score}/${attempt.total}`} icon="target" />
        <StatCard label="Percentage" value={`${percent(score, attempt.total)}%`} icon="chart" />
        <StatCard label="Wrong / skipped" value={`${wrong} / ${attempt.total - score - wrong}`} icon="close" />
        <StatCard label="Time taken" value={`${minutes} min`} icon="clock" />
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-semibold text-ink-900">Answer review</h2>
        <ol className="mt-3 space-y-5">
          {attempt.test.questions.map(({ question: q }, n) => {
            const chosen = answers[q.id];
            const options = parseOptions(q.options);
            const status = chosen === undefined ? "Skipped" : chosen === q.answer ? "Correct" : "Wrong";
            return (
              <li key={q.id} className="border-t border-sand-200 pt-4 first:border-0 first:pt-0">
                <p className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-ink-400">Q{n + 1}</span>
                  <span className={status === "Correct" ? "text-brand-700" : status === "Wrong" ? "text-red-600" : "text-ink-400"}>{status}</span>
                </p>
                <BiText en={q.textEn} ta={q.textTa} lang="both" className="mt-1 block text-sm font-semibold text-ink-900" />
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {options.map((o, i) => (
                    <li
                      key={i}
                      className={`flex gap-2 rounded-xl border px-3 py-2 text-xs ${i === q.answer ? "border-brand-400 bg-brand-50 font-semibold" : i === chosen ? "border-red-300 bg-red-50" : "border-sand-200"}`}
                    >
                      <span>{LETTERS[i]}.</span>
                      <BiText en={o.en} ta={o.ta} lang="both" />
                    </li>
                  ))}
                </ul>
                {(q.explanationEn || q.explanationTa) && (
                  <BiText en={q.explanationEn} ta={q.explanationTa} lang="both" className="mt-2 block rounded-xl bg-sand-100/70 px-3 py-2 text-xs text-ink-700" />
                )}
              </li>
            );
          })}
        </ol>
      </Card>
    </>
  );
}

export default function ResultPage({ params }: PageProps<"/student/tests/result/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Result params={params} />
    </Suspense>
  );
}
