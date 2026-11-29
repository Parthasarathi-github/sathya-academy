import "server-only";
import { istDay } from "@/lib/activity";
import { prisma } from "@/lib/db";

/** Study plan (batch timetable) dates are whole days in India time. */
export const istMidnight = (day: string) => new Date(`${day}T00:00:00+05:30`);
const DAY_MS = 86_400_000;

export type PlanStatus = "DONE" | "NOW" | "NEXT";

const withStatus = <T extends { startsOn: Date; endsOn: Date }>(items: T[]) => {
  const today = istMidnight(istDay()).getTime();
  return items.map((i) => ({
    ...i,
    status: (i.endsOn.getTime() < today ? "DONE" : i.startsOn.getTime() <= today ? "NOW" : "NEXT") as PlanStatus,
  }));
};

const include = { topic: { select: { id: true, title: true } } } as const;

/** Whole plan for a course, in date order. */
export async function coursePlan(course: string) {
  return withStatus(await prisma.studyPlanItem.findMany({ where: { course }, orderBy: [{ startsOn: "asc" }, { id: "asc" }], include }));
}

/** Plan items overlapping [today + fromDays, today + toDays]. */
export async function planBetween(course: string, fromDays: number, toDays: number) {
  const today = istMidnight(istDay()).getTime();
  return withStatus(
    await prisma.studyPlanItem.findMany({
      where: { course, endsOn: { gte: new Date(today + fromDays * DAY_MS) }, startsOn: { lte: new Date(today + toDays * DAY_MS) } },
      orderBy: [{ startsOn: "asc" }, { id: "asc" }],
      include,
    }),
  );
}
export type PlanItem = Awaited<ReturnType<typeof coursePlan>>[number];
