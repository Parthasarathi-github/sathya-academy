import "server-only";
import { prisma } from "@/lib/db";

const DAY_MS = 86_400_000;

/** India date as "YYYY-MM-DD". */
export const istDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const shift = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Marks today as a study day (watching a class, taking a test…). Never fails the caller. */
export async function recordActivity(userId: number) {
  const day = istDay();
  await prisma.activity.upsert({ where: { userId_day: { userId, day } }, create: { userId, day }, update: {} }).catch(() => {});
}

/**
 * Current streak (consecutive study days ending today, or yesterday if not studied yet today),
 * best streak, and which of the last 14 days were active.
 */
export async function studyStreak(userId: number) {
  const rows = await prisma.activity.findMany({ where: { userId }, orderBy: { day: "desc" }, take: 400, select: { day: true } });
  const days = new Set(rows.map((r) => r.day));
  const today = istDay();

  let current = 0;
  let cursor = days.has(today) ? today : shift(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = shift(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const { day } of [...rows].reverse()) {
    run = prev && shift(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }

  const last14 = Array.from({ length: 14 }, (_, i) => {
    const day = shift(today, i - 13);
    return { day, active: days.has(day) };
  });
  return { current, best, totalDays: days.size, studiedToday: days.has(today), last14 };
}
