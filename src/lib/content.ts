import { courses } from "@/content/site";

export const courseSlugs = courses.map((c) => c.slug) as [string, ...string[]];
export const isCourse = (v: unknown): v is string => typeof v === "string" && courseSlugs.includes(v);

export const LETTERS = ["A", "B", "C", "D"] as const;
export type Bilingual = { en: string; ta: string };

/** Accepts youtu.be/ID, youtube.com/watch?v=ID, /live/ID, /shorts/ID, /embed/ID or a bare 11-char id. */
export function youtubeId(input: string): string | null {
  const value = input.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:live|shorts|embed)\/([^/?#]+)/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export function parseOptions(json: string): Bilingual[] {
  try {
    const value = JSON.parse(json);
    if (Array.isArray(value)) return value.map((o) => ({ en: String(o?.en ?? ""), ta: String(o?.ta ?? "") }));
  } catch {}
  return [];
}

export function parseAnswers(json: string): Record<string, number> {
  try {
    const value = JSON.parse(json);
    if (value && typeof value === "object") return value as Record<string, number>;
  } catch {}
  return {};
}

/** Minimal RFC-4180 CSV parser (quoted fields, "" escapes, CRLF/LF). Strips a UTF-8 BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export const CSV_COLUMNS = [
  "topic",
  "question_en",
  "question_ta",
  "a_en",
  "a_ta",
  "b_en",
  "b_ta",
  "c_en",
  "c_ta",
  "d_en",
  "d_ta",
  "answer",
  "explanation_en",
  "explanation_ta",
  "difficulty",
] as const;

export type QuestionInput = {
  textEn: string;
  textTa: string;
  options: Bilingual[];
  answer: number;
  explanationEn: string;
  explanationTa: string;
  difficulty: Difficulty;
};

/** Validates one question. Returns an error message or the cleaned question. */
export function validateQuestion(raw: {
  textEn?: string;
  textTa?: string;
  options: Partial<Bilingual>[];
  answer?: string;
  explanationEn?: string;
  explanationTa?: string;
  difficulty?: string;
}): QuestionInput | string {
  const t = (v?: string) => (v ?? "").trim();
  const textEn = t(raw.textEn);
  const textTa = t(raw.textTa);
  if (!textEn && !textTa) return "Question text is empty (English or Tamil needed).";
  if (textEn.length > 2000 || textTa.length > 2000) return "Question text is too long.";

  const options = raw.options.map((o) => ({ en: t(o.en), ta: t(o.ta) }));
  if (options.length !== 4 || options.some((o) => !o.en && !o.ta)) return "All 4 options (A–D) need text.";
  if (options.some((o) => o.en.length > 500 || o.ta.length > 500)) return "An option is too long.";

  const answer = LETTERS.indexOf(t(raw.answer).toUpperCase() as (typeof LETTERS)[number]);
  if (answer < 0) return "Answer must be A, B, C or D.";

  const level = t(raw.difficulty).toUpperCase() || "MEDIUM";
  if (!DIFFICULTIES.includes(level as Difficulty)) return "Difficulty must be EASY, MEDIUM or HARD (or empty).";

  return {
    textEn,
    textTa,
    options,
    answer,
    explanationEn: t(raw.explanationEn).slice(0, 2000),
    explanationTa: t(raw.explanationTa).slice(0, 2000),
    difficulty: level as Difficulty,
  };
}

/** Marks = correct × marksPerQ − wrong × negative (skipped questions score 0). */
export function grade(
  questions: { id: number; answer: number }[],
  answers: Record<string, number>,
  { marksPerQ = 1, negative = 0 }: { marksPerQ?: number; negative?: number } = {},
) {
  let correct = 0;
  let wrong = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (a === undefined) continue;
    if (a === q.answer) correct++;
    else wrong++;
  }
  const score = Math.round((correct * marksPerQ - wrong * negative) * 100) / 100;
  return { score, correct, wrong };
}

export const percent = (score: number, total: number) => (total ? Math.round((score / total) * 100) : 0);

/** 12 → "12", 12.5 → "12.5", 0.333 → "0.33". */
export const marks = (n: number) => String(Math.round(n * 100) / 100);

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const difficultyTone: Record<string, string> = {
  EASY: "bg-brand-50 text-brand-700",
  MEDIUM: "bg-gold-100 text-gold-600",
  HARD: "bg-red-50 text-red-600",
};

export const msUntil = (deadline: number | null) => (deadline === null ? null : Math.max(0, deadline - Date.now()));

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV download (with BOM so Excel shows Tamil text correctly). */
export function csvResponse(filename: string, rows: unknown[][]) {
  const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Rupees in Indian format: 12500 → "₹12,500". */
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const isRecent = (date: Date, days: number) => Date.now() - date.getTime() < days * 86_400_000;

export const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** Date → `<input type="datetime-local">` value in India time ("" for null). */
export const istInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16) : "");

/** Date → `<input type="date">` value in India time ("" for null). */
export const istDateInput = (d: Date | null | undefined) => istInput(d).slice(0, 10);
