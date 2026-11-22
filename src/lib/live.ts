import "server-only";
import { prisma } from "@/lib/db";

/** Students see a live class until 3 hours after it starts. */
const LIVE_WINDOW_MS = 3 * 60 * 60 * 1000;
/** "Live now" is shown from 10 minutes before the start. */
const EARLY_MS = 10 * 60 * 1000;

export async function currentLiveClasses(course: string) {
  const now = Date.now();
  const live = await prisma.liveClass.findMany({
    where: { course, startsAt: { gte: new Date(now - LIVE_WINDOW_MS) } },
    orderBy: { startsAt: "asc" },
    take: 3,
  });
  return live.map((l) => ({ ...l, isLive: now >= l.startsAt.getTime() - EARLY_MS }));
}

/** Admin list: upcoming plus the last 7 days. */
export const recentLiveClasses = (course: string) =>
  prisma.liveClass.findMany({
    where: { course, startsAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    orderBy: { startsAt: "asc" },
  });
