"use client";

import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { saveAttemptAnswers, submitAttempt } from "@/app/content-actions";
import { buttonClass } from "@/components/ui";
import { LETTERS, type Bilingual } from "@/lib/content";

export type RunnerQuestion = {
  id: number;
  textEn: string;
  textTa: string;
  options: Bilingual[];
  /** Only sent for practice tests. */
  answer?: number;
  explanationEn?: string;
  explanationTa?: string;
};

type Lang = "both" | "en" | "ta";

export function BiText({ en, ta, lang, className = "" }: { en: string; ta: string; lang: Lang; className?: string }) {
  const parts = lang === "en" ? [en || ta] : lang === "ta" ? [ta || en] : [en, ta].filter(Boolean);
  return (
    <span className={className}>
      {parts.map((p, i) => (
        <span key={i} className={i > 0 ? "mt-0.5 block text-[0.95em] opacity-80" : "block"}>
          {p}
        </span>
      ))}
    </span>
  );
}

export function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div role="group" aria-label="Question language" className="inline-flex rounded-full border border-sand-300 bg-white p-0.5 text-xs font-semibold">
      {(
        [
          ["both", "Both"],
          ["en", "English"],
          ["ta", "தமிழ்"],
        ] as const
      ).map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={lang === v}
          onClick={() => setLang(v)}
          className={`rounded-full px-3 py-1.5 ${lang === v ? "bg-ink-900 text-white" : "text-ink-600"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

export function TestRunner({
  attemptId,
  title,
  mode,
  initialLeft,
  questions,
  initialAnswers,
}: {
  attemptId: number;
  title: string;
  mode: "EXAM" | "PRACTICE";
  /** Milliseconds left when the page was rendered on the server (null = no time limit). */
  initialLeft: number | null;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, number>;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers);
  const [lang, setLang] = useState<Lang>("both");
  const [left, setLeft] = useState<number | null>(initialLeft);
  const [submitting, setSubmitting] = useState(false);
  const answersRef = useRef(answers);
  const submittingRef = useRef(false);
  const dirty = useRef(false);

  const submit = useCallback(
    (auto = false) => {
      if (submittingRef.current) return;
      const unanswered = questions.length - Object.keys(answersRef.current).length;
      if (!auto && !confirm(unanswered > 0 ? `${unanswered} question(s) not answered. Submit anyway?` : "Submit the test?")) return;
      submittingRef.current = true;
      setSubmitting(true);
      startTransition(() => submitAttempt(attemptId, answersRef.current));
    },
    [attemptId, questions.length],
  );

  // Timer based on the server's remaining time (the phone's clock may be wrong); auto-submits at zero.
  useEffect(() => {
    if (initialLeft === null) return;
    const end = Date.now() + initialLeft;
    const t = setInterval(() => {
      const ms = Math.max(0, end - Date.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(t);
        submit(true);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [initialLeft, submit]);

  // Autosave every few seconds when something changed.
  useEffect(() => {
    const t = setInterval(() => {
      if (!dirty.current) return;
      dirty.current = false;
      saveAttemptAnswers(attemptId, answersRef.current).catch(() => (dirty.current = true));
    }, 4000);
    return () => clearInterval(t);
  }, [attemptId]);

  function choose(qid: number, i: number) {
    if (submitting) return;
    if (mode === "PRACTICE" && answersRef.current[qid] !== undefined) return;
    const next = { ...answersRef.current, [qid]: i };
    answersRef.current = next;
    dirty.current = true;
    setAnswers(next);
  }

  const answered = Object.keys(answers).length;
  const correct = mode === "PRACTICE" ? questions.filter((q) => answers[q.id] === q.answer).length : 0;

  return (
    <div className="pb-24">
      <div className="sticky top-[65px] z-20 -mx-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-sand-200 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-900">{title}</p>
          <p className="text-xs text-ink-500">
            Answered {answered}/{questions.length}
            {mode === "PRACTICE" && ` · Correct ${correct}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LangToggle lang={lang} setLang={setLang} />
          {left !== null && (
            <span
              role="timer"
              aria-live="off"
              className={`rounded-full px-3 py-1.5 font-mono text-sm font-semibold ${left < 60_000 ? "bg-red-600 text-white" : "bg-ink-900 text-white"}`}
            >
              {pad(Math.floor(left / 60_000))}:{pad(Math.floor((left % 60_000) / 1000))}
            </span>
          )}
        </div>
      </div>

      <ol className="space-y-4">
        {questions.map((q, n) => {
          const chosen = answers[q.id];
          const revealed = mode === "PRACTICE" && chosen !== undefined;
          return (
            <li key={q.id} className="rounded-3xl border border-sand-200 bg-white p-5 shadow-soft">
              <p className="text-xs font-semibold text-ink-400">Question {n + 1}</p>
              <BiText en={q.textEn} ta={q.textTa} lang={lang} className="mt-1 block text-[15px] font-semibold text-ink-900" />
              <div className="mt-4 grid gap-2">
                {q.options.map((o, i) => {
                  const isChosen = chosen === i;
                  const tone = revealed
                    ? i === q.answer
                      ? "border-brand-500 bg-brand-50"
                      : isChosen
                        ? "border-red-400 bg-red-50"
                        : "border-sand-200 opacity-70"
                    : isChosen
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-sand-300 hover:border-ink-400";
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => choose(q.id, i)}
                      aria-pressed={isChosen}
                      disabled={submitting || revealed}
                      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${tone}`}
                    >
                      <span className="font-semibold">{LETTERS[i]}.</span>
                      <BiText en={o.en} ta={o.ta} lang={lang} />
                    </button>
                  );
                })}
              </div>
              {revealed && (
                <div className={`mt-3 rounded-2xl px-4 py-3 text-sm ${chosen === q.answer ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>
                  <p className="font-semibold">{chosen === q.answer ? "Correct!" : `Wrong — correct answer is ${LETTERS[q.answer ?? 0]}.`}</p>
                  {(q.explanationEn || q.explanationTa) && (
                    <BiText en={q.explanationEn ?? ""} ta={q.explanationTa ?? ""} lang={lang} className="mt-1 block text-ink-700" />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:pl-72">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="text-xs text-ink-500">Your answers are saved automatically.</p>
          <button type="button" onClick={() => submit()} disabled={submitting} className={buttonClass("gold", "px-6 py-3")}>
            {submitting ? "Submitting…" : mode === "PRACTICE" ? "Finish practice" : "Submit test"}
          </button>
        </div>
      </div>
    </div>
  );
}
