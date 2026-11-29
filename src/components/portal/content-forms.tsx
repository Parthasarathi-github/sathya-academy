"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  addCurrentAffairsMonth,
  addQuestion,
  addVideo,
  createAnnouncement,
  createSubject,
  createTopic,
  createPlanItem,
  createUnit,
  deleteNode,
  generatePlan,
  importQuestions,
  moveChapterToUnit,
  renameNode,
  scheduleLiveClass,
  startVideoUpload,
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

export function SubjectForm({ course }: { course: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createSubject);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="title" label="Subject name" required error={errors.title} maxLength={120} />
      <SelectField
        name="kind"
        label="Type"
        defaultValue="REGULAR"
        options={[
          { value: "REGULAR", label: "Regular subject" },
          { value: "CURRENT_AFFAIRS", label: "Current affairs (monthly)" },
        ]}
      />
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="plus" className="h-4 w-4" /> Add subject
      </Submit>
    </form>
  );
}

/** One-line "add child" form used inside the syllabus tree (unit under subject, chapter under unit). */
export function InlineAddForm({ kind, parentId, placeholder }: { kind: "unit" | "chapter"; parentId: number; placeholder: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(kind === "unit" ? createUnit : createTopic);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-wrap items-start gap-2" noValidate>
      <input type="hidden" name={kind === "unit" ? "subjectId" : "unitId"} value={parentId} />
      <input
        name="title"
        required
        maxLength={120}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 rounded-xl border border-sand-300 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none"
      />
      <button type="submit" disabled={pending} className={buttonClass(kind === "unit" ? "ink" : "outline", "!px-3 !py-2 text-xs")}>
        <Icon name="plus" className="h-3.5 w-3.5" /> {kind === "unit" ? "Unit" : "Chapter"}
      </button>
      {(errors.title || state.status === "error") && <p className="w-full text-xs text-red-600">{errors.title ?? state.message}</p>}
    </form>
  );
}

export function RenameNodeButton({ type, id, title }: { type: "subject" | "unit" | "chapter"; id: number; title: string }) {
  return (
    <form
      action={renameNode}
      onSubmit={(e) => {
        const next = prompt(`New ${type} name`, title)?.trim();
        if (!next || next === title) return e.preventDefault();
        (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value = next;
      }}
    >
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="title" />
      <button type="submit" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
        Rename
      </button>
    </form>
  );
}

export type NodeCounts = { units?: number; chapters?: number; videos: number; materials: number; questions: number; tests: number };

/** Delete for any syllabus node. Empty → simple confirm; with content → shows what goes and asks to type DELETE. */
export function DeleteNodeButton({ type, id, title, counts }: { type: "subject" | "unit" | "chapter"; id: number; title: string; counts: NodeCounts }) {
  const lines = [
    counts.units && `${counts.units} unit(s)`,
    counts.chapters && `${counts.chapters} chapter(s)`,
    counts.videos && `${counts.videos} class video(s)`,
    counts.materials && `${counts.materials} PDF(s)`,
    counts.questions && `${counts.questions} question(s)`,
    counts.tests && `${counts.tests} test(s) and all student results for them`,
  ].filter(Boolean);
  return (
    <form
      action={deleteNode}
      onSubmit={(e) => {
        if (lines.length === 0) {
          if (!confirm(`Delete ${type} "${title}"?`)) e.preventDefault();
          return;
        }
        const typed = prompt(
          `Delete ${type} "${title}" and EVERYTHING inside it?\n\n• ${lines.join("\n• ")}\n\nQuestions also used in other tests (e.g. a full mock) are kept.\nThis cannot be undone. Type DELETE to confirm.`,
        );
        if (typed?.trim().toUpperCase() !== "DELETE") return e.preventDefault();
      }}
    >
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="confirm" value={lines.length ? "DELETE" : ""} />
      <button type="submit" className="font-semibold text-red-600 underline-offset-2 hover:underline">
        Delete
      </button>
    </form>
  );
}

/** Dropdown to move a chapter into another unit; submits on change. */
export function MoveChapterSelect({ id, unitId, units }: { id: number; unitId: number | null; units: Option[] }) {
  return (
    <form action={moveChapterToUnit}>
      <input type="hidden" name="id" value={id} />
      <select
        name="unitId"
        defaultValue={unitId ?? ""}
        aria-label="Move to unit"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="max-w-40 rounded-lg border border-sand-300 bg-white px-2 py-1 text-xs text-ink-700"
      >
        <option value="" disabled>
          Move to…
        </option>
        {units.map((u) => (
          <option key={u.value} value={u.value}>
            {u.label}
          </option>
        ))}
      </select>
    </form>
  );
}

export function CurrentAffairsMonthForm({ course, month }: { course: string; month: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(addCurrentAffairsMonth);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="month" label="Month" type="month" required defaultValue={month} error={errors.month} />
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="newspaper" className="h-4 w-4" /> Add month
      </Submit>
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

export function AddVideoForm({ topics, others, bunny }: { topics: Option[]; others: OtherCourse[]; bunny: boolean }) {
  const { state, pending, formRef, onSubmit, submit, errors } = useFormAction(addVideo);
  const sharable = others.filter((c) => c.topics.length > 0);
  const [source, setSource] = useState<"bunny" | "youtube">(bunny ? "bunny" : "youtube");
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState("");

  // Bunny: upload the file straight from the browser to Bunny (resumable), then save the class with the new video ID.
  async function onBunnySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = data.get("file");
    setUploadError("");
    if (!(file instanceof File) || file.size === 0) return submit(data);
    if (!data.get("topicId") || String(data.get("title") ?? "").trim().length < 2) return submit(data);

    const permit = await startVideoUpload(String(data.get("title")));
    if ("error" in permit) return setUploadError(permit.error ?? "Upload failed.");

    const { Upload } = await import("tus-js-client");
    const leave = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener("beforeunload", leave);
    setProgress(0);
    const ok = await new Promise<boolean>((resolve) => {
      new Upload(file, {
        endpoint: "https://video.bunnycdn.com/tusupload",
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        headers: {
          AuthorizationSignature: permit.signature,
          AuthorizationExpire: String(permit.expire),
          VideoId: permit.videoId,
          LibraryId: permit.libraryId,
        },
        metadata: { filetype: file.type || "video/mp4", title: String(data.get("title")) },
        onProgress: (sent, total) => setProgress(Math.floor((sent / total) * 100)),
        onError: () => resolve(false),
        onSuccess: () => resolve(true),
      }).start();
    });
    window.removeEventListener("beforeunload", leave);
    setProgress(null);
    if (!ok) return setUploadError("Upload stopped (internet problem?). Please try again.");
    data.set("url", permit.videoId);
    data.delete("file");
    submit(data);
  }

  const uploading = progress !== null;
  return (
    <form ref={formRef} onSubmit={source === "bunny" ? onBunnySubmit : onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        {bunny && (
          <button
            type="button"
            onClick={() => setSource("bunny")}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${source === "bunny" ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
          >
            Upload video (Bunny)
          </button>
        )}
        <button
          type="button"
          onClick={() => setSource("youtube")}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold ${source === "youtube" ? "bg-ink-900 text-white" : "bg-sand-100 text-ink-600 hover:bg-sand-200"}`}
        >
          YouTube link
        </button>
      </div>
      <SelectField name="topicId" label="Chapter" required placeholder="Select chapter" options={topics} error={errors.topicId} />
      <TextField name="title" label="Class title" required error={errors.title} maxLength={150} />
      {source === "bunny" ? (
        <div className="space-y-3 sm:col-span-2">
          <div>
            <label htmlFor="video-file" className="block text-sm font-medium text-ink-800">
              Video file (MP4 from Zoom / phone / OBS)
            </label>
            <input
              id="video-file"
              name="file"
              type="file"
              accept="video/*"
              disabled={uploading}
              className="mt-2 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-xs font-semibold text-ink-500">Already uploaded in the Bunny dashboard? Paste its video ID instead</summary>
            <TextField name="url" label="Bunny video ID (or its link)" maxLength={300} className="mt-3" />
          </details>
          {errors.url && <p className="text-sm text-red-600">{errors.url}</p>}
        </div>
      ) : (
        <TextField name="url" label="YouTube link (unlisted)" required error={errors.url} maxLength={300} />
      )}
      <TextField name="classDate" label="Class date (optional)" type="date" error={errors.classDate} />
      {sharable.length > 0 && (
        <details className="rounded-2xl border border-sand-200 bg-sand-100/50 p-4 sm:col-span-2">
          <summary className="cursor-pointer text-sm font-semibold text-ink-800">Common class? Also add it to other courses</summary>
          <p className="mt-2 text-xs text-ink-500">Pick the chapter it belongs to in each course. Leave as “Don’t add” to skip.</p>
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
        {uploading && (
          <div>
            <div className="flex justify-between text-xs font-semibold text-ink-600">
              <span>Uploading to Bunny… keep this page open</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand-200">
              <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        {uploadError && <FormMessage status="error" message={uploadError} />}
        {!uploading && !uploadError && <FormMessage status={state.status} message={state.message} />}
        <Submit pending={pending || uploading}>
          <Icon name="plus" className="h-4 w-4" /> {source === "bunny" ? "Upload & add class" : "Add class video"}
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
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink-800 sm:col-span-2">
        <input type="checkbox" name="pinned" className="h-4 w-4 accent-ink-900" /> 📌 Pin to the top of the notice board
      </label>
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
    if (!data.get("topicId")) return setMessage({ status: "error", text: "Select a chapter." });
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) return setMessage({ status: "error", text: "Choose a PDF file." });
    if (file.size > 25 * 1024 * 1024) return setMessage({ status: "error", text: "PDF is larger than 25 MB." });

    setPending(true);
    setMessage(null);
    try {
      const post = async (step: string, body: unknown) => {
        const res = await fetch(`/api/admin/materials?step=${step}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "Upload failed.");
        return json;
      };
      const start = await post("start", { size: file.size });
      if (start.mode === "unavailable") throw new Error("PDF upload needs cloud storage (R2). Add the R2 settings first.");
      if (start.mode === "cloud") {
        // Straight to R2 storage (no size limit from our server), then confirm.
        const put = await fetch(start.uploadUrl, { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: file }).catch(() => null);
        if (!put?.ok) throw new Error("Upload to storage failed. Check the internet (or the R2 CORS setting) and try again.");
        await post("finish", { storedName: start.storedName, topicId: data.get("topicId"), title: data.get("title"), fileName: file.name });
      } else {
        const res = await fetch("/api/admin/materials", { method: "POST", body: data });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error ?? "Upload failed.");
      }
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
      <SelectField name="topicId" label="Chapter" required placeholder="Select chapter" options={topics} />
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
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="topicId" label="Chapter" options={[{ value: "", label: "No chapter (general)" }, ...topics]} />
        <SelectField
          name="difficulty"
          label="Difficulty"
          defaultValue="MEDIUM"
          options={[
            { value: "EASY", label: "Easy" },
            { value: "MEDIUM", label: "Medium" },
            { value: "HARD", label: "Hard" },
          ]}
        />
      </div>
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
        <li>One question per row. Answer column: A, B, C or D. Topic column must match a chapter name (or leave empty).</li>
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

export function PlanItemForm({ course, chapters }: { course: string; chapters: Option[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createPlanItem);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="course" value={course} />
      <TextField name="startsOn" label="From" type="date" required error={errors.startsOn} />
      <TextField name="endsOn" label="To (empty = same day)" type="date" error={errors.endsOn} />
      <TextField name="title" label="What is taught" required error={errors.title} maxLength={150} className="sm:col-span-2" />
      <SelectField name="topicId" label="Chapter (optional)" options={[{ value: "", label: "No chapter (e.g. revision week, mock test)" }, ...chapters]} error={errors.topicId} className="sm:col-span-2" />
      <TextArea name="note" label="Note (optional)" rows={2} maxLength={1000} error={errors.note} className="sm:col-span-2" />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="plus" className="h-4 w-4" /> Add to plan
        </Submit>
      </div>
    </form>
  );
}

export function GeneratePlanForm({ course, today }: { course: string; today: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(generatePlan);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="course" value={course} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="startsOn" label="Batch starts on" type="date" required defaultValue={today} error={errors.startsOn} />
        <TextField name="days" label="Days per chapter" type="number" inputMode="numeric" required defaultValue="3" error={errors.days} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="sparkle" className="h-4 w-4" /> Fill plan from syllabus
      </Submit>
    </form>
  );
}