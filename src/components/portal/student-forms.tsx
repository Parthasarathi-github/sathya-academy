"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPracticeQuiz } from "@/app/content-actions";
import { askDoubt, saveVideoNote, updateMyProfile } from "@/app/learning-actions";
import { FormMessage, SelectField, TextArea, TextField } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/useFormAction";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

type Option = { value: string; label: string };

function Submit({ pending, children, tone = "ink" }: { pending: boolean; children: ReactNode; tone?: "ink" | "gold" }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass(tone, "w-full sm:w-auto")}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

function Chips({ name, options, defaultValue }: { name: string; options: Option[]; defaultValue: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label
          key={o.value}
          className="cursor-pointer rounded-full border border-sand-300 bg-white px-3.5 py-2 text-sm text-ink-700 transition has-[:checked]:border-ink-900 has-[:checked]:bg-ink-900 has-[:checked]:text-white"
        >
          <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function PracticeBuilderForm({ topics, mistakes, saved }: { topics: Option[]; mistakes: number; saved: number }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createPracticeQuiz);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      <fieldset>
        <legend className="text-sm font-medium text-ink-800">Questions from</legend>
        <div className="mt-2">
          <Chips
            name="source"
            defaultValue="bank"
            options={[
              { value: "bank", label: "Question bank" },
              { value: "mistakes", label: `My mistakes (${mistakes})` },
              { value: "saved", label: `Saved (${saved})` },
            ]}
          />
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="topicId" label="Chapter" options={[{ value: "", label: "All chapters" }, ...topics]} error={errors.topicId} />
        <SelectField
          name="difficulty"
          label="Difficulty"
          options={[
            { value: "", label: "Any" },
            { value: "EASY", label: "Easy" },
            { value: "MEDIUM", label: "Medium" },
            { value: "HARD", label: "Hard" },
          ]}
        />
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink-800">Number of questions</legend>
        <div className="mt-2">
          <Chips name="count" defaultValue="10" options={["5", "10", "20", "30", "50"].map((v) => ({ value: v, label: v }))} />
        </div>
        {errors.count && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.count}</p>}
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-ink-800">Mode</legend>
        <div className="mt-2">
          <Chips
            name="timer"
            defaultValue="0"
            options={[
              { value: "0", label: "Learn — see answers instantly" },
              { value: "10", label: "Timed 10 min" },
              { value: "20", label: "Timed 20 min" },
              { value: "30", label: "Timed 30 min" },
            ]}
          />
        </div>
      </fieldset>
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending} tone="gold">
        <Icon name="sparkle" className="h-4 w-4" /> Start my practice
      </Submit>
    </form>
  );
}

/** One-click practice quiz from a preset source (e.g. "mistakes", "saved"). */
export function QuickPracticeButton({ source, count = 20, label, tone = "gold" }: { source: string; count?: number; label: string; tone?: "ink" | "gold" }) {
  const { state, pending, formRef, onSubmit } = useFormAction(createPracticeQuiz);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="inline-flex flex-col gap-2">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="count" value={count} />
      <input type="hidden" name="timer" value="0" />
      <button type="submit" disabled={pending} className={buttonClass(tone)}>
        <Icon name="refresh" className="h-4 w-4" /> {pending ? "Preparing…" : label}
      </button>
      {state.status === "error" && <p className="text-xs font-medium text-red-600">{state.message}</p>}
    </form>
  );
}

export function DoubtForm({ videos = [], videoId }: { videos?: Option[]; videoId?: number }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(askDoubt);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      {videoId ? (
        <input type="hidden" name="videoId" value={videoId} />
      ) : (
        videos.length > 0 && <SelectField name="videoId" label="About a class (optional)" options={[{ value: "", label: "General doubt" }, ...videos]} />
      )}
      <TextArea name="question" label="Your doubt (English or Tamil)" rows={4} required error={errors.question} />
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="chat" className="h-4 w-4" /> Ask teacher
      </Submit>
    </form>
  );
}

export function ProfileForm({ email, city }: { email: string; city: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(updateMyProfile, { reset: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <TextField name="email" label="Email (optional)" type="email" inputMode="email" defaultValue={email} error={errors.email} maxLength={120} />
      <TextField name="city" label="Town / city" defaultValue={city} error={errors.city} maxLength={60} />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>Save profile</Submit>
      </div>
    </form>
  );
}

/** Private notes under a class video; autosaves while typing. */
export function VideoNotes({ videoId, initial }: { videoId: number; initial: string }) {
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(initial);

  function schedule(value: string) {
    setText(value);
    latest.current = value;
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await saveVideoNote(videoId, latest.current);
        setStatus(res.ok ? "saved" : "error");
      } catch {
        setStatus("error");
      }
    }, 900);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={`note-${videoId}`} className="text-sm font-semibold text-ink-900">
          My notes
        </label>
        <span className="text-xs text-ink-400">
          {status === "saving" ? "Saving…" : status === "saved" ? "Saved ✓" : status === "error" ? "Could not save — check network" : "Only you can see these"}
        </span>
      </div>
      <textarea
        id={`note-${videoId}`}
        value={text}
        onChange={(e) => schedule(e.target.value)}
        rows={6}
        maxLength={5000}
        placeholder="Key points, formulas, page numbers… (saved automatically)"
        className="mt-2 block w-full rounded-2xl border border-sand-300 bg-white px-4 py-3 text-sm leading-relaxed text-ink-900 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
      />
    </div>
  );
}

/** One tap: a 10-question untimed practice quiz from one chapter. */
export function ChapterPracticeButton({ topicId, questions }: { topicId: number; questions: number }) {
  const { state, pending, formRef, onSubmit } = useFormAction(createPracticeQuiz);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-2" noValidate>
      <input type="hidden" name="source" value="bank" />
      <input type="hidden" name="topicId" value={topicId} />
      <input type="hidden" name="count" value={Math.min(10, Math.max(5, questions))} />
      <button type="submit" disabled={pending} className={buttonClass("outline", "px-5 py-2.5")}>
        <Icon name="refresh" className="h-4 w-4" /> {pending ? "Preparing…" : `Practise ${Math.min(10, questions)} random questions`}
      </button>
      {state.status === "error" && <p className="text-xs text-red-600">{state.message ?? "Could not start practice."}</p>}
    </form>
  );
}