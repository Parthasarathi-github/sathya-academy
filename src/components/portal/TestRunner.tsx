"use client";

import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { submitAttempt, saveAttemptAnswers } from "@/app/content-actions";
import { toggleBookmark } from "@/app/learning-actions";
import { Icon } from "@/components/icons";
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

export type Lang = "both" | "en" | "ta";

export function BiText({ en, ta, lang, className = "" }: { en: string; ta: string; lang: Lang; className?: string }) {
  const parts = lang === "en" ? [en || ta] : lang === "ta" ? [ta || en] : [en, ta].filter(Boolean);
  return (
    <span className={className}>
      {parts.map((p, i) => (
        <span key={i} className={`whitespace-pre-line ${i > 0 ? "mt-0.5 block text-[0.95em] opacity-80" : "block"}`}>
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
          ["en", "EN"],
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

/** Star button to save a question for revision (students only). */
export function BookmarkButton({ questionId, initial, compact = false }: { questionId: number; initial: boolean; compact?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={saved}
      onClick={async () => {
        setBusy(true);
        setSaved(!saved);
        try {
          setSaved(await toggleBookmark(questionId));
        } catch {
          setSaved(saved);
        } finally {
          setBusy(false);
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border text-xs font-semibold transition ${compact ? "px-2.5 py-1" : "px-3 py-1.5"} ${saved ? "border-gold-400 bg-gold-50 text-gold-600" : "border-sand-300 bg-white text-ink-500 hover:text-ink-900"}`}
    >
      <Icon name="bookmark" className="h-3.5 w-3.5" fill={saved ? "currentColor" : "none"} />
      {saved ? "Saved" : "Save"}
    </button>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (ms: number) => {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

type Meta = { marked: number[]; visited: number[] };

export function TestRunner({
  attemptId,
  title,
  mode,
  initialLeft,
  questions,
  initialAnswers,
  bookmarked,
  marksPerQ,
  negative,
}: {
  attemptId: number;
  title: string;
  mode: "EXAM" | "PRACTICE";
  /** Milliseconds left when the page was rendered on the server (null = no time limit). */
  initialLeft: number | null;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, number>;
  bookmarked: number[];
  marksPerQ: number;
  negative: number;
}) {
  const practice = mode === "PRACTICE";
  const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers);
  const [lang, setLang] = useState<Lang>("both");
  const [left, setLeft] = useState<number | null>(initialLeft);
  const [submitting, setSubmitting] = useState(false);
  const [current, setCurrent] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [visited, setVisited] = useState<Set<number>>(new Set(questions[0] ? [questions[0].id] : []));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const answersRef = useRef(answers);
  const submittingRef = useRef(false);
  const dirty = useRef(false);
  const saved = new Set(bookmarked);
  const metaKey = `sa-attempt-${attemptId}`;

  // Review flags live only in this browser (they don't affect marks).
  useEffect(() => {
    try {
      const meta = JSON.parse(localStorage.getItem(metaKey) ?? "null") as Meta | null;
      if (meta) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring browser-only state after hydration
        setMarked(new Set(meta.marked));
        setVisited((v) => new Set([...v, ...meta.visited]));
      }
    } catch {}
  }, [metaKey]);
  useEffect(() => {
    try {
      localStorage.setItem(metaKey, JSON.stringify({ marked: [...marked], visited: [...visited] } satisfies Meta));
    } catch {}
  }, [marked, visited, metaKey]);

  const doSubmit = useCallback(() => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setConfirming(false);
    try {
      localStorage.removeItem(metaKey);
    } catch {}
    startTransition(() => submitAttempt(attemptId, answersRef.current));
  }, [attemptId, metaKey]);

  // Timer based on the server's remaining time (the phone's clock may be wrong); auto-submits at zero.
  useEffect(() => {
    if (initialLeft === null) return;
    const end = Date.now() + initialLeft;
    const t = setInterval(() => {
      const ms = Math.max(0, end - Date.now());
      setLeft(ms);
      if (ms === 0) {
        clearInterval(t);
        doSubmit();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [initialLeft, doSubmit]);

  // Autosave every few seconds when something changed.
  useEffect(() => {
    const t = setInterval(() => {
      if (!dirty.current) return;
      dirty.current = false;
      setSaveState("saving");
      saveAttemptAnswers(attemptId, answersRef.current)
        .then(() => setSaveState(dirty.current ? "saving" : "saved"))
        .catch(() => {
          dirty.current = true;
          setSaveState("offline");
        });
    }, 4000);
    return () => clearInterval(t);
  }, [attemptId]);

  // Warn before closing the tab with unsaved answers.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty.current && !submittingRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  const setAnswer = useCallback((qid: number, value: number | null) => {
    if (submittingRef.current) return;
    if (practice && answersRef.current[qid] !== undefined) return;
    const next = { ...answersRef.current };
    if (value === null) delete next[qid];
    else next[qid] = value;
    answersRef.current = next;
    dirty.current = true;
    setAnswers(next);
  }, [practice]);

  const go = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(questions.length - 1, i));
      setCurrent(n);
      setVisited((v) => (v.has(questions[n].id) ? v : new Set(v).add(questions[n].id)));
      setPaletteOpen(false);
      if (showAll) document.getElementById(`q-${questions[n].id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [questions, showAll],
  );

  const toggleMark = (qid: number) =>
    setMarked((m) => {
      const next = new Set(m);
      if (next.has(qid)) next.delete(qid);
      else next.add(qid);
      return next;
    });

  // Keyboard: A–D or 1–4 to answer, ← → to move.
  useEffect(() => {
    if (showAll) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const q = questions[current];
      if (!q) return;
      const k = e.key.toLowerCase();
      const idx = "abcd".indexOf(k) >= 0 ? "abcd".indexOf(k) : "1234".indexOf(k);
      if (idx >= 0 && idx < q.options.length) setAnswer(q.id, idx);
      else if (e.key === "ArrowRight") go(current + 1);
      else if (e.key === "ArrowLeft") go(current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, questions, showAll, go, setAnswer]);

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const markedCount = questions.filter((q) => marked.has(q.id)).length;
  const correct = practice ? questions.filter((q) => answers[q.id] === q.answer).length : 0;
  const q = questions[current];

  const paletteTone = (qq: RunnerQuestion, i: number) => {
    const a = answers[qq.id] !== undefined;
    const m = marked.has(qq.id);
    const base = i === current && !showAll ? "ring-2 ring-ink-900 ring-offset-2 " : "";
    if (practice && a) return base + (answers[qq.id] === qq.answer ? "bg-brand-500 text-white" : "bg-red-500 text-white");
    if (a && m) return base + "bg-gold-400 text-ink-950 after:absolute after:-right-0.5 after:-top-0.5 after:h-2.5 after:w-2.5 after:rounded-full after:bg-brand-500 after:ring-2 after:ring-white";
    if (m) return base + "bg-gold-400 text-ink-950";
    if (a) return base + "bg-brand-500 text-white";
    if (visited.has(qq.id)) return base + "border border-red-300 bg-red-50 text-red-700";
    return base + "border border-sand-300 bg-white text-ink-600";
  };

  const palette = (
    <div>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
        {questions.map((qq, i) => (
          <button
            key={qq.id}
            type="button"
            onClick={() => go(i)}
            aria-label={`Question ${i + 1}`}
            className={`relative grid h-10 place-items-center rounded-xl text-sm font-semibold transition ${paletteTone(qq, i)}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-ink-500">
        {practice ? (
          <>
            <Legend tone="bg-brand-500" label="Correct" />
            <Legend tone="bg-red-500" label="Wrong" />
          </>
        ) : (
          <>
            <Legend tone="bg-brand-500" label={`Answered (${answered})`} />
            <Legend tone="bg-gold-400" label={`For review (${markedCount})`} />
            <Legend tone="border border-red-300 bg-red-50" label="Not answered" />
            <Legend tone="border border-sand-300 bg-white" label="Not visited" />
          </>
        )}
      </ul>
    </div>
  );

  const renderQuestion = (qq: RunnerQuestion, n: number) => {
    const chosen = answers[qq.id];
    const revealed = practice && chosen !== undefined;
    return (
      <article id={`q-${qq.id}`} key={qq.id} className="scroll-mt-40 rounded-3xl border border-sand-200 bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ink-400">
            Question {n + 1} of {questions.length}
            {!practice && (
              <span className="ml-2 font-medium text-ink-400">
                (+{marksPerQ}
                {negative > 0 && ` / −${negative}`})
              </span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {!practice && (
              <button
                type="button"
                onClick={() => toggleMark(qq.id)}
                aria-pressed={marked.has(qq.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${marked.has(qq.id) ? "border-gold-400 bg-gold-100 text-gold-600" : "border-sand-300 text-ink-500"}`}
              >
                <Icon name="flag" className="h-3.5 w-3.5" /> {marked.has(qq.id) ? "Marked" : "Review later"}
              </button>
            )}
            <BookmarkButton questionId={qq.id} initial={saved.has(qq.id)} />
          </div>
        </div>
        <BiText en={qq.textEn} ta={qq.textTa} lang={lang} className="mt-3 block text-base font-semibold leading-relaxed text-ink-900" />
        <div className="mt-5 grid gap-2.5">
          {qq.options.map((o, i) => {
            const isChosen = chosen === i;
            const tone = revealed
              ? i === qq.answer
                ? "border-brand-500 bg-brand-50"
                : isChosen
                  ? "border-red-400 bg-red-50"
                  : "border-sand-200 opacity-70"
              : isChosen
                ? "border-ink-900 bg-ink-900 text-white shadow-soft"
                : "border-sand-300 hover:border-ink-400 hover:bg-sand-100/50";
            return (
              <button
                key={i}
                type="button"
                onClick={() => setAnswer(qq.id, i)}
                aria-pressed={isChosen}
                disabled={submitting || revealed}
                className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm transition ${tone}`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${isChosen && !revealed ? "bg-white text-ink-900" : "bg-sand-100 text-ink-700"}`}>
                  {LETTERS[i]}
                </span>
                <BiText en={o.en} ta={o.ta} lang={lang} className="pt-0.5" />
              </button>
            );
          })}
        </div>
        {!practice && chosen !== undefined && (
          <button type="button" onClick={() => setAnswer(qq.id, null)} className="mt-3 text-xs font-semibold text-ink-500 underline-offset-2 hover:text-ink-900 hover:underline">
            Clear response
          </button>
        )}
        {revealed && (
          <div className={`mt-4 rounded-2xl px-4 py-3 text-sm ${chosen === qq.answer ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>
            <p className="font-semibold">{chosen === qq.answer ? "Correct! 🎉" : `Wrong — the correct answer is ${LETTERS[qq.answer ?? 0]}.`}</p>
            {(qq.explanationEn || qq.explanationTa) && (
              <BiText en={qq.explanationEn ?? ""} ta={qq.explanationTa ?? ""} lang={lang} className="mt-1 block text-ink-700" />
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="pb-28">
      {/* Top bar */}
      <div className="sticky top-[65px] z-20 -mx-4 mb-5 border-b border-sand-200 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900">{title}</p>
            <p className="text-xs text-ink-500">
              {answered}/{questions.length} answered
              {practice ? ` · ${correct} correct` : markedCount > 0 && ` · ${markedCount} for review`}
              <span className="ml-2 text-ink-400">{saveState === "saving" ? "· saving…" : saveState === "offline" ? "· offline, will retry" : "· saved"}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <LangToggle lang={lang} setLang={setLang} />
            {left !== null && (
              <span
                role="timer"
                aria-live="off"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-sm font-semibold ${left < 60_000 ? "animate-pulse bg-red-600 text-white" : left < 300_000 ? "bg-gold-400 text-ink-950" : "bg-ink-900 text-white"}`}
              >
                <Icon name="clock" className="h-4 w-4" />
                {clock(left)}
              </span>
            )}
          </div>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand-200">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(answered / Math.max(1, questions.length)) * 100}%` }} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <button type="button" onClick={() => setShowAll(!showAll)} className="text-xs font-semibold text-brand-700 underline-offset-2 hover:underline">
              {showAll ? "Show one question at a time" : "Show all questions on one page"}
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 lg:hidden"
            >
              <Icon name="grid" className="h-3.5 w-3.5" /> Questions
            </button>
          </div>

          {showAll ? (
            <div className="space-y-4">{questions.map((qq, n) => renderQuestion(qq, n))}</div>
          ) : (
            q && (
              <>
                {renderQuestion(q, current)}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button type="button" onClick={() => go(current - 1)} disabled={current === 0} className={buttonClass("outline", "px-5 py-2.5 disabled:opacity-40")}>
                    ← Previous
                  </button>
                  <div className="flex flex-wrap gap-2">
                    {!practice && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!marked.has(q.id)) toggleMark(q.id);
                          go(current + 1);
                        }}
                        className={buttonClass("outline", "px-4 py-2.5")}
                      >
                        <Icon name="flag" className="h-4 w-4" /> Review & next
                      </button>
                    )}
                    {current < questions.length - 1 ? (
                      <button type="button" onClick={() => go(current + 1)} className={buttonClass("ink", "px-5 py-2.5")}>
                        {practice ? "Next" : "Save & next"} →
                      </button>
                    ) : (
                      <button type="button" onClick={() => setConfirming(true)} className={buttonClass("gold", "px-5 py-2.5")}>
                        Finish
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 hidden text-center text-[11px] text-ink-400 sm:block">Tip: press A–D to answer, ← → to move.</p>
              </>
            )
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-3xl border border-sand-200 bg-white p-4 shadow-soft">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Question palette</p>
            {palette}
          </div>
        </aside>
      </div>

      {/* Mobile palette drawer */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink-950/50 lg:hidden" onClick={() => setPaletteOpen(false)}>
          <div className="max-h-[75vh] w-full overflow-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-semibold text-ink-900">Questions</p>
              <button type="button" onClick={() => setPaletteOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-sand-100">
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            {palette}
          </div>
        </div>
      )}

      {/* Submit summary */}
      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/50 p-4" onClick={() => setConfirming(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="submit-title" className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="submit-title" className="font-display text-xl font-semibold text-ink-900">
              {practice ? "Finish practice?" : "Submit the test?"}
            </h2>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Summary label="Answered" value={answered} tone="bg-brand-50 text-brand-800" />
              <Summary label="Not answered" value={questions.length - answered} tone="bg-red-50 text-red-700" />
              <Summary label="For review" value={markedCount} tone="bg-gold-50 text-gold-600" />
            </dl>
            {!practice && questions.length - answered > 0 && (
              <p className="mt-3 text-xs text-ink-500">Unanswered questions get 0 marks{negative > 0 ? "; wrong answers lose marks, so skipping a pure guess can be wise." : "."}</p>
            )}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirming(false)} className={buttonClass("outline", "flex-1 px-4 py-2.5")}>
                Go back
              </button>
              <button type="button" onClick={doSubmit} disabled={submitting} className={buttonClass("gold", "flex-1 px-4 py-2.5")}>
                {submitting ? "Submitting…" : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:pl-72">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="hidden text-xs text-ink-500 sm:block">Answers are saved automatically — you can resume if the network drops.</p>
          <p className="text-xs font-semibold text-ink-600 sm:hidden">
            {answered}/{questions.length} done
          </p>
          <button type="button" onClick={() => setConfirming(true)} disabled={submitting} className={buttonClass("gold", "shrink-0 px-6 py-3")}>
            {submitting ? "Submitting…" : practice ? "Finish practice" : "Submit test"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ${tone}`} /> {label}
    </li>
  );
}

function Summary({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className={`rounded-2xl px-2 py-3 ${tone}`}>
      <dd className="font-display text-2xl font-semibold">{value}</dd>
      <dt className="text-[11px] font-medium">{label}</dt>
    </div>
  );
}
