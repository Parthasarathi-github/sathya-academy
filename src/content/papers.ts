/**
 * Exams listed on the public "Question Papers" pages.
 * Built from the exam details of each course (see site.ts / exams.ts), so adding an
 * exam there adds it here automatically. The papers themselves live in the student portal.
 */
import type { ExamDetail } from "./exams";
import { type Course, courses } from "./site";

export type PaperExam = { id: string; detail: ExamDetail; course: Course };

const seen = new Set<string>();
export const paperExams: PaperExam[] = courses.flatMap((course) =>
  (course.details ?? []).flatMap((detail) => {
    if (seen.has(detail.id)) return [];
    seen.add(detail.id);
    return [{ id: detail.id, detail, course }];
  }),
);

export const paperGroups = courses
  .map((course) => ({ course, exams: paperExams.filter((e) => e.course.slug === course.slug) }))
  .filter((g) => g.exams.length > 0);

export function getPaperExam(id: string) {
  return paperExams.find((e) => e.id === id);
}
