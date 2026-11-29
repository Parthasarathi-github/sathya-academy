import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { startAttempt } from "@/app/content-actions";
import { Icon } from "@/components/icons";
import { BackLink, Card, PageSkeleton, PageTitle } from "@/components/portal/PortalShell";
import { formatDate } from "@/components/portal/admin-ui";
import { buttonClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { marks } from "@/lib/content";
import { prisma } from "@/lib/db";
import { attemptPercent } from "@/lib/progress";
import { maxMarks, testStatus } from "@/lib/tests";

export const metadata: Metadata = { title: "Test instructions" };

async function TestIntro({ params }: { params: PageProps<"/student/tests/[id]">["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const user = await requireUser("STUDENT");
  const test = await prisma.test.findFirst({
    where: { id, course: user.course ?? "", OR: [{ published: true, ownerId: null }, { ownerId: user.id }] },
    include: {
      topic: { select: { title: true } },
      _count: { select: { questions: true } },
      attempts: { where: { userId: user.id }, orderBy: { startedAt: "desc" } },
    },
  });
  if (!test) notFound();

  const status = testStatus(test);
  const n = test._count.questions;
  const done = test.attempts.filter((a) => a.submittedAt);
  const open = test.attempts.find((a) => !a.submittedAt);
  const left = test.maxAttempts ? Math.max(0, test.maxAttempts - done.length) : null;
  const canStart = status === "OPEN" && n > 0 && (left === null || left > 0 || !!open);
  const exam = test.mode === "EXAM";

  const facts = [
    { label: "Questions", value: String(n) },
    { label: "Total marks", value: marks(maxMarks(test, n)) },
    { label: "Time", value: exam && test.durationMin ? `${test.durationMin} min` : "No limit" },
    { label: "Per question", value: `+${marks(test.marksPerQ)}${test.negative > 0 ? ` / −${marks(test.negative)}` : ""}` },
  ];

  const rules = [
    exam
      ? "The timer starts when you press Start and keeps running even if you close the app. The test submits automatically when time is up."
      : "Practice mode: you see the correct answer and explanation right after choosing an option.",
    test.negative > 0
      ? `Wrong answers cost ${marks(test.negative)} mark${test.negative === 1 ? "" : "s"}. Unanswered questions get 0 — skip if you are unsure.`
      : "There is no negative marking. Attempt every question.",
    "Your answers are saved automatically. If the network drops, open the test again to resume.",
    "Use “Mark for review” to come back to a question. The palette shows answered, skipped and marked questions.",
    "Keyboard: A–D or 1–4 to choose, ← → to move between questions.",
  ];

  return (
    <>
      <BackLink href="/student/tests">All tests</BackLink>
      <PageTitle title={test.title} subtitle={`${test.topic?.title ?? "All topics"} · ${exam ? "Timed mock test" : "Practice set"}`} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => (
              <Card key={f.label} className="!p-4">
                <p className="text-xs text-ink-500">{f.label}</p>
                <p className="mt-1 font-display text-xl font-semibold text-ink-900">{f.value}</p>
              </Card>
            ))}
          </div>

          {test.instructions && (
            <Card>
              <h2 className="font-display text-lg font-semibold text-ink-900">From your teacher</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700">{test.instructions}</p>
            </Card>
          )}

          <Card>
            <h2 className="font-display text-lg font-semibold text-ink-900">Instructions</h2>
            <ul className="mt-3 space-y-2.5">
              {rules.map((r) => (
                <li key={r} className="flex gap-3 text-sm leading-relaxed text-ink-700">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  {r}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card tone="dark">
            {status === "UPCOMING" && <p className="text-sm text-white/70">This test opens on <b className="text-white">{test.opensAt && formatDate(test.opensAt)}</b>.</p>}
            {status === "CLOSED" && <p className="text-sm text-white/70">This test closed on <b className="text-white">{test.closesAt && formatDate(test.closesAt)}</b>.</p>}
            {status === "OPEN" && test.closesAt && <p className="text-sm text-white/70">Available until <b className="text-white">{formatDate(test.closesAt)}</b>.</p>}
            {left !== null && <p className="mt-2 text-sm text-white/70">Attempts left: <b className="text-white">{left} of {test.maxAttempts}</b></p>}
            {n === 0 && <p className="text-sm text-white/70">Questions are being added. Please check back soon.</p>}
            {canStart ? (
              <form action={startAttempt} className="mt-5">
                <input type="hidden" name="id" value={test.id} />
                <button className={buttonClass("gold", "w-full")}>{open ? "Resume test" : done.length ? "Start again" : "Start test"}</button>
              </form>
            ) : (
              left === 0 && <p className="mt-4 text-sm font-semibold text-gold-300">You have used all attempts.</p>
            )}
          </Card>

          {done.length > 0 && (
            <Card>
              <h2 className="font-display text-lg font-semibold text-ink-900">Your attempts</h2>
              <ul className="mt-3 divide-y divide-sand-200">
                {done.map((a, i) => (
                  <li key={a.id}>
                    <Link href={`/student/tests/result/${a.id}`} className="flex items-center justify-between py-3 text-sm hover:text-brand-700">
                      <span className="text-ink-600">
                        #{done.length - i} · {a.submittedAt && formatDate(a.submittedAt)}
                      </span>
                      <span className="font-semibold text-ink-900">
                        {marks(a.score ?? 0)}/{marks(maxMarks(test, a.total))} · {attemptPercent(a, test.marksPerQ)}% →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function TestIntroPage({ params }: PageProps<"/student/tests/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TestIntro params={params} />
    </Suspense>
  );
}
