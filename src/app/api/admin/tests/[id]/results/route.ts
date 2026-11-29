import { getCurrentUser } from "@/lib/auth";
import { csvResponse, marks } from "@/lib/content";
import { prisma } from "@/lib/db";
import { maxMarks, percentile, testRanking } from "@/lib/tests";

/** Rank list of a test as CSV (first attempt of each student). */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/tests/[id]/results">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not allowed.", { status: 403 });
  const id = Number((await ctx.params).id);
  const test = Number.isInteger(id)
    ? await prisma.test.findFirst({ where: { id, ownerId: null }, include: { _count: { select: { questions: true } } } })
    : null;
  if (!test) return new Response("Not found.", { status: 404 });

  const [ranking, users] = await Promise.all([
    testRanking(test.id),
    prisma.user.findMany({ where: { attempts: { some: { testId: test.id } } }, select: { id: true, username: true, phone: true } }),
  ]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const max = maxMarks(test, test._count.questions);
  const rows = ranking.map((r) => [
    r.rank,
    r.name,
    byId.get(r.userId)?.username ?? "",
    byId.get(r.userId)?.phone ?? "",
    marks(r.score),
    marks(max),
    max ? Math.round((r.score / max) * 100) : 0,
    percentile(r.rank, ranking.length),
    r.correct,
    r.wrong,
    Math.round(r.timeMs / 60_000),
  ]);
  const safe = test.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || `test-${test.id}`;
  return csvResponse(`${safe}-results.csv`, [
    ["Rank", "Name", "Student ID", "Phone", "Score", "Out of", "Percent", "Percentile", "Correct", "Wrong", "Minutes"],
    ...rows,
  ]);
}
