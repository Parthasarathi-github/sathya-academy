import "server-only";
import { percent } from "@/lib/content";
import { prisma } from "@/lib/db";

/** Percentage of the maximum marks (can be negative with negative marking). */
export const attemptPercent = (a: { score: number | null; total: number }, marksPerQ: number) =>
  percent(a.score ?? 0, a.total * marksPerQ);

export async function studentStats(userId: number, course: string | null) {
  const c = course ?? "";
  const [videosTotal, videosDone, attempts] = await Promise.all([
    prisma.video.count({ where: { topic: { course: c } } }),
    prisma.videoView.count({ where: { userId, completed: true, video: { topic: { course: c } } } }),
    prisma.attempt.findMany({
      where: { userId, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      include: { test: { select: { title: true, mode: true, kind: true, marksPerQ: true, ownerId: true, topic: { select: { title: true } }, subject: { select: { title: true } } } } },
    }),
  ]);
  const pcts = attempts.map((a) => Math.max(0, attemptPercent(a, a.test.marksPerQ)));
  const avg = pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) : null;
  const correct = attempts.reduce((s, a) => s + (a.correct ?? 0), 0);
  const answered = attempts.reduce((s, a) => s + (a.correct ?? 0) + (a.wrong ?? 0), 0);
  return {
    videosTotal,
    videosDone,
    completion: percent(videosDone, videosTotal),
    testsTaken: new Set(attempts.map((a) => a.testId)).size,
    avg,
    questionsSolved: answered,
    accuracy: answered ? percent(correct, answered) : null,
    attempts,
  };
}
