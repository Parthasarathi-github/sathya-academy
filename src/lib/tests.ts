import "server-only";
import { prisma } from "@/lib/db";

type Window = { opensAt: Date | null; closesAt: Date | null };

export type TestStatus = "UPCOMING" | "OPEN" | "CLOSED";

export function testStatus(t: Window, now = Date.now()): TestStatus {
  if (t.opensAt && now < t.opensAt.getTime()) return "UPCOMING";
  if (t.closesAt && now > t.closesAt.getTime()) return "CLOSED";
  return "OPEN";
}

export const maxMarks = (t: { marksPerQ: number }, questions: number) => Math.round(t.marksPerQ * questions * 100) / 100;

export type RankRow = {
  attemptId: number;
  userId: number;
  name: string;
  score: number;
  correct: number;
  wrong: number;
  timeMs: number;
  rank: number;
};

/**
 * Leaderboard of a test using each student's FIRST submitted attempt (re-takes don't improve rank).
 * Ties: higher score first, then less time taken.
 */
export async function testRanking(testId: number): Promise<RankRow[]> {
  const attempts = await prisma.attempt.findMany({
    where: { testId, submittedAt: { not: null }, user: { role: "STUDENT" } },
    orderBy: { submittedAt: "asc" },
    select: { id: true, userId: true, score: true, correct: true, wrong: true, startedAt: true, submittedAt: true, user: { select: { name: true } } },
  });
  const first = new Map<number, (typeof attempts)[number]>();
  for (const a of attempts) if (!first.has(a.userId)) first.set(a.userId, a);

  const rows = [...first.values()]
    .map((a) => ({
      attemptId: a.id,
      userId: a.userId,
      name: a.user.name,
      score: a.score ?? 0,
      correct: a.correct ?? 0,
      wrong: a.wrong ?? 0,
      timeMs: (a.submittedAt?.getTime() ?? 0) - a.startedAt.getTime(),
      rank: 0,
    }))
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);

  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    r.rank = prev && prev.score === r.score ? prev.rank : i + 1;
  });
  return rows;
}

/** Share of students who scored below this rank (100 = top). */
export const percentile = (rank: number, students: number) =>
  students <= 1 ? 100 : Math.round(((students - rank) / (students - 1)) * 100);
