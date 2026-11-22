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
] as const;

export type QuestionInput = {
  textEn: string;
  textTa: string;
  options: Bilingual[];
  answer: number;
  explanationEn: string;
  explanationTa: string;
};

/** Validates one question. Returns an error message or the cleaned question. */
export function validateQuestion(raw: {
  textEn?: string;
  textTa?: string;
  options: Partial<Bilingual>[];
  answer?: string;
  explanationEn?: string;
  explanationTa?: string;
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

  return {
    textEn,
    textTa,
    options,
    answer,
    explanationEn: t(raw.explanationEn).slice(0, 2000),
    explanationTa: t(raw.explanationTa).slice(0, 2000),
  };
}

/** Score = number of correct answers. */
export function grade(questions: { id: number; answer: number }[], answers: Record<string, number>) {
  return questions.reduce((sum, q) => sum + (answers[q.id] === q.answer ? 1 : 0), 0);
}

export const percent = (score: number, total: number) => (total ? Math.round((score / total) * 100) : 0);

export const msUntil = (deadline: number | null) => (deadline === null ? null : Math.max(0, deadline - Date.now()));

export const isRecent = (date: Date, days: number) => Date.now() - date.getTime() < days * 86_400_000;
