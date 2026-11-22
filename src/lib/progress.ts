import "server-only";
import { percent } from "@/lib/content";
import { prisma } from "@/lib/db";

export async function studentStats(userId: number, course: string | null) {
  const c = course ?? "";
  const [videosTotal, videosDone, attempts] = await Promise.all([
    prisma.video.count({ where: { topic: { course: c } } }),
    prisma.videoView.count({ where: { userId, completed: true, video: { topic: { course: c } } } }),
    prisma.attempt.findMany({
      where: { userId, submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      include: { test: { select: { title: true, mode: true } } },
    }),
  ]);
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + percent(a.score ?? 0, a.total), 0) / attempts.length) : null;
  return {
    videosTotal,
    videosDone,
    completion: percent(videosDone, videosTotal),
    testsTaken: new Set(attempts.map((a) => a.testId)).size,
    avg,
    attempts,
  };
}
