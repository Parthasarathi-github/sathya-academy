import "server-only";
import { parseAnswers } from "@/lib/content";
import { prisma } from "@/lib/db";

type Latest = { correct: boolean; topicId: number | null; at: number };

/**
 * The student's most recent answer to every question they have attempted
 * (across all submitted tests and practice), oldest attempts first so newer answers win.
 */
async function latestAnswers(userId: number) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, submittedAt: { not: null } },
    orderBy: { submittedAt: "desc" },
    take: 200,
    select: {
      answers: true,
      submittedAt: true,
      test: { select: { questions: { select: { question: { select: { id: true, answer: true, topicId: true } } } } } },
    },
  });
  const latest = new Map<number, Latest>();
  for (const a of attempts.reverse()) {
    const answers = parseAnswers(a.answers);
    for (const { question: q } of a.test.questions) {
      const chosen = answers[q.id];
      if (chosen === undefined) continue;
      latest.set(q.id, { correct: chosen === q.answer, topicId: q.topicId, at: a.submittedAt?.getTime() ?? 0 });
    }
  }
  return latest;
}

/** Questions whose latest answer was wrong — the "mistakes notebook". Newest mistakes first. */
export async function mistakeIds(userId: number) {
  const latest = await latestAnswers(userId);
  return [...latest.entries()]
    .filter(([, v]) => !v.correct)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => id);
}

export type TopicAccuracy = { topicId: number; title: string; subject: string | null; attempted: number; correct: number; accuracy: number };

/** Accuracy per topic from the latest answers. Weakest first. */
export async function topicAccuracy(userId: number): Promise<TopicAccuracy[]> {
  const latest = await latestAnswers(userId);
  const byTopic = new Map<number, { attempted: number; correct: number }>();
  for (const v of latest.values()) {
    if (v.topicId === null) continue;
    const t = byTopic.get(v.topicId) ?? { attempted: 0, correct: 0 };
    t.attempted++;
    if (v.correct) t.correct++;
    byTopic.set(v.topicId, t);
  }
  if (byTopic.size === 0) return [];
  const topics = await prisma.topic.findMany({ where: { id: { in: [...byTopic.keys()] } }, select: { id: true, title: true, unit: { select: { subject: { select: { title: true } } } } } });
  return topics
    .map((t) => {
      const s = byTopic.get(t.id)!;
      return { topicId: t.id, title: t.title, subject: t.unit?.subject.title ?? null, ...s, accuracy: Math.round((s.correct / s.attempted) * 100) };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);
}
