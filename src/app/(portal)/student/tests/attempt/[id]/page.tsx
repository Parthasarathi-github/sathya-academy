import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portal/PortalShell";
import { TestRunner, type RunnerQuestion } from "@/components/portal/TestRunner";
import { requireUser } from "@/lib/auth";
import { msUntil, parseAnswers, parseOptions } from "@/lib/content";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Test" };

async function Attempt({ params }: { params: PageProps<"/student/tests/attempt/[id]">["params"] }) {
  const user = await requireUser("STUDENT");
  const id = Number((await params).id);
  const attempt = Number.isInteger(id)
    ? await prisma.attempt.findFirst({
        where: { id, userId: user.id },
        include: { test: { include: { questions: { orderBy: { position: "asc" }, include: { question: true } } } } },
      })
    : null;
  if (!attempt) notFound();
  if (attempt.submittedAt) redirect(`/student/tests/result/${attempt.id}`);

  const { test } = attempt;
  const practice = test.mode === "PRACTICE";
  // Exams never send correct answers to the browser; practice needs them for instant feedback.
  const questions: RunnerQuestion[] = test.questions.map(({ question: q }) => ({
    id: q.id,
    textEn: q.textEn,
    textTa: q.textTa,
    options: parseOptions(q.options),
    ...(practice ? { answer: q.answer, explanationEn: q.explanationEn, explanationTa: q.explanationTa } : {}),
  }));

  const deadline = test.durationMin ? attempt.startedAt.getTime() + test.durationMin * 60_000 : null;
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id, questionId: { in: questions.map((q) => q.id) } },
    select: { questionId: true },
  });

  return (
    <TestRunner
      attemptId={attempt.id}
      title={test.title}
      mode={practice ? "PRACTICE" : "EXAM"}
      initialLeft={msUntil(deadline)}
      questions={questions}
      initialAnswers={parseAnswers(attempt.answers)}
      bookmarked={bookmarks.map((b) => b.questionId)}
      marksPerQ={test.marksPerQ}
      negative={test.negative}
    />
  );
}

export default function AttemptPage({ params }: PageProps<"/student/tests/attempt/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Attempt params={params} />
    </Suspense>
  );
}
