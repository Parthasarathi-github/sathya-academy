"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  addQuestion,
  addVideo,
  createAnnouncement,
  createTest,
  createTopic,
  importQuestions,
  renameTopic,
  scheduleLiveClass,
  type ImportState,
} from "@/app/content-actions";
import { FormMessage, RadioGroup, SelectField, TextArea, TextField } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/useFormAction";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

type Option = { value: string; label: string };

function Submit({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass("ink", "w-full sm:w-auto")}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function TopicForm({ course }: { course: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createTopic);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="title" label="New topic name" required error={errors.title} maxLength={120} />
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="plus" className="h-4 w-4" /> Add topic
      </Submit>
    </form>
  );
}

export function RenameTopicButton({ id, title }: { id: number; title: string }) {
  return (
    <form
      action={renameTopic}
      onSubmit={(e) => {
        const next = prompt("New topic name", title)?.trim();
        if (!next || next === title) return e.preventDefault();
        (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value = next;
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="title" />
      <button type="submit" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
        Rename
      </button>
    </form>
  );
}

export type OtherCourse = { slug: string; name: string; topics: Option[] };

/** Tick boxes to send the same live class / notice to other courses too. */
function AlsoCourses({ others, label }: { others: OtherCourse[]; label: string }) {
  if (others.length === 0) return null;
  return (
    <fieldset className="sm:col-span-2">
      <legend className="block text-sm font-medium text-ink-800">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {others.map((c) => (
          <label
            key={c.slug}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-sand-300 bg-white px-3.5 py-2 text-sm text-ink-700 has-[:checked]:border-ink-900 has-[:checked]:bg-ink-900 has-[:checked]:text-white"
          >
            <input type="checkbox" name="alsoCourses" value={c.slug} className="h-4 w-4 accent-gold-400" />
            {c.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AddVideoForm({ topics, others }: { topics: Option[]; others: OtherCourse[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(addVideo);
  const sharable = others.filter((c) => c.topics.length > 0);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <SelectField name="topicId" label="Topic" required placeholder="Select topic" options={topics} error={errors.topicId} />
      <TextField name="title" label="Class title" required error={errors.title} maxLength={150} />
      <TextField name="url" label="YouTube link (unlisted)" required error={errors.url} maxLength={300} />
      <TextField name="classDate" label="Class date (optional)" type="date" error={errors.classDate} />
      {sharable.length > 0 && (
        <details className="rounded-2xl border border-sand-200 bg-sand-100/50 p-4 sm:col-span-2">
          <summary className="cursor-pointer text-sm font-semibold text-ink-800">Common class? Also add it to other courses</summary>
          <p className="mt-2 text-xs text-ink-500">Pick the topic it belongs to in each course. Leave as “Don’t add” to skip.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {sharable.map((c) => (
              <SelectField
                key={c.slug}
                name="alsoTopic"
                label={c.name}
                options={[{ value: "", label: "Don’t add" }, ...c.topics]}
              />
            ))}
          </div>
        </details>
      )}
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="plus" className="h-4 w-4" /> Add class video
        </Submit>
      </div>
    </form>
  );
}

export function LiveClassForm({ course, others }: { course: string; others: OtherCourse[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(scheduleLiveClass);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="title" label="Class title" required error={errors.title} maxLength={150} />
      <TextField name="startsAt" label="Starts at (India time)" type="datetime-local" required error={errors.startsAt} />
      <TextField name="url" label="Meeting link (Google Meet / Zoom / YouTube Live)" required error={errors.url} maxLength={500} className="sm:col-span-2" />
      <AlsoCourses others={others} label="Common class? Also show it to (optional)" />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="video" className="h-4 w-4" /> Schedule live class
        </Submit>
      </div>
    </form>
  );
}

export function AnnouncementForm({ course, others }: { course: string; others: OtherCourse[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createAnnouncement);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="title" label="Heading" required error={errors.title} maxLength={150} className="sm:col-span-2" />
      <TextArea name="body" label="Message (optional)" rows={4} error={errors.body} className="sm:col-span-2" />
      <AlsoCourses others={others} label="Also post to (optional)" />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="bell" className="h-4 w-4" /> Post notice
        </Submit>
      </div>
    </form>
  );
}

export function UploadMaterialForm({ topics }: { topics: Option[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ status: "success" | "error"; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!data.get("topicId")) return setMessage({ status: "error", text: "Select a topic." });
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) return setMessage({ status: "error", text: "Choose a PDF file." });
    if (file.size > 25 * 1024 * 1024) return setMessage({ status: "error", text: "PDF is larger than 25 MB." });

    setPending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/materials", { method: "POST", body: data });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      formRef.current?.reset();
      setMessage({ status: "success", text: "PDF uploaded. Students can view it now." });
      router.refresh();
    } catch (err) {
      setMessage({ status: "error", text: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <SelectField name="topicId" label="Topic" required placeholder="Select topic" options={topics} />
      <TextField name="title" label="Title (optional — defaults to file name)" maxLength={150} />
      <div className="sm:col-span-2">
        <label htmlFor="file" className="block text-sm font-medium text-ink-800">
          PDF file (max 25 MB)<span className="text-gold-500"> *</span>
        </label>
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,.pdf"
          className="mt-2 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
      </div>
      <div className="space-y-4 sm:col-span-2">
        {message && <FormMessage status={message.status} message={message.text} />}
        <Submit pending={pending}>
          <Icon name="file" className="h-4 w-4" /> {pending ? "Uploading…" : "Upload PDF"}
        </Submit>
      </div>
    </form>
  );
}

export function AddQuestionForm({ course, topics }: { course: string; topics: Option[] }) {
  const { state, pending, formRef, onSubmit } = useFormAction(addQuestion);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <SelectField name="topicId" label="Topic" options={[{ value: "", label: "No topic (general)" }, ...topics]} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea name="textEn" label="Question (English)" rows={2} />
        <TextArea name="textTa" label="Question (Tamil)" rows={2} />
      </div>
      {(["a", "b", "c", "d"] as const).map((l) => (
        <div key={l} className="grid gap-4 sm:grid-cols-2">
          <TextField name={`${l}_en`} label={`Option ${l.toUpperCase()} (English)`} maxLength={500} />
          <TextField name={`${l}_ta`} label={`Option ${l.toUpperCase()} (Tamil)`} maxLength={500} />
        </div>
      ))}
      <RadioGroup name="answer" label="Correct answer" required options={["A", "B", "C", "D"].map((v) => ({ value: v, label: v }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea name="explanationEn" label="Explanation (English, optional)" rows={2} />
        <TextArea name="explanationTa" label="Explanation (Tamil, optional)" rows={2} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="plus" className="h-4 w-4" /> Add question
      </Submit>
    </form>
  );
}

export function ImportQuestionsForm({ course }: { course: string }) {
  const { state, pending, formRef, onSubmit } = useFormAction<ImportState>(importQuestions);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-600">
        <li>
          <a href="/api/admin/questions-template" download className="font-semibold text-brand-700 underline">
            Download the template
          </a>{" "}
          and open it in Excel / Google Sheets.
        </li>
        <li>One question per row. Answer column: A, B, C or D. Topic must match a topic name (or leave empty).</li>
        <li>Save as <b>CSV UTF-8</b> and upload it here.</li>
      </ol>
      <input
        name="file"
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        className="block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
      />
      <FormMessage status={state.status} message={state.message} />
      {state.rowErrors && state.rowErrors.length > 0 && (
        <ul className="max-h-48 space-y-1 overflow-auto rounded-xl bg-red-50 p-3 text-xs text-red-700">
          {state.rowErrors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <Submit pending={pending}>
        <Icon name="file" className="h-4 w-4" /> Upload questions
      </Submit>
    </form>
  );
}

export function CreateTestForm({ course, topics }: { course: string; topics: Option[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createTest);
  const [mode, setMode] = useState("EXAM");
  return (
    <form ref={formRef} onSubmit={onSubmit} onReset={() => setMode("EXAM")} onChange={(e) => {
      const t = e.target;
      if (t instanceof HTMLInputElement && t.name === "mode") setMode(t.value);
    }} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="title" label="Test name" required error={errors.title} maxLength={150} className="sm:col-span-2" />
      <RadioGroup
        name="mode"
        label="Test type"
        required
        defaultValue="EXAM"
        error={errors.mode}
        className="sm:col-span-2"
        options={[
          { value: "EXAM", label: "Timed exam — answers after submit" },
          { value: "PRACTICE", label: "Practice — answer shown at once" },
        ]}
      />
      <SelectField name="topicId" label="Questions from" options={[{ value: "", label: "All topics" }, ...topics]} error={errors.topicId} />
      <TextField name="count" label="Number of questions (picked at random)" type="number" inputMode="numeric" required defaultValue="20" error={errors.count} />
      {mode === "EXAM" && (
        <TextField name="durationMin" label="Duration (minutes)" type="number" inputMode="numeric" required defaultValue="30" error={errors.durationMin} />
      )}
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="clipboard" className="h-4 w-4" /> Create test
        </Submit>
      </div>
    </form>
  );
}
