"use client";

import { useMemo, useState, type ReactNode } from "react";
import { addLeadNote, answerDoubt, recordPayment, updateStudent } from "@/app/admin-actions";
import { addTestQuestions, createTest, updateQuestion, updateTest } from "@/app/content-actions";
import { FormMessage, RadioGroup, SelectField, TextArea, TextField } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/useFormAction";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

type Option = { value: string; label: string };

const DIFFICULTY_OPTIONS = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

function Submit({ pending, children, className = "w-full sm:w-auto" }: { pending: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass("ink", className)}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

function Checkbox({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-300 bg-white px-4 py-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-ink-900" />
      <span className="text-sm">
        <span className="font-medium text-ink-800">{label}</span>
        {hint && <span className="block text-xs text-ink-500">{hint}</span>}
      </span>
    </label>
  );
}

/* ---------- tests ---------- */

export type TestSettingsValues = {
  title: string;
  instructions: string;
  mode: string;
  durationMin: string;
  marksPerQ: string;
  negative: string;
  opensAt: string;
  closesAt: string;
  maxAttempts: string;
  kind: string;
  topicId: string;
  subjectId: string;
};

const EMPTY_SETTINGS: TestSettingsValues = {
  title: "",
  instructions: "",
  mode: "EXAM",
  durationMin: "30",
  marksPerQ: "1",
  negative: "0",
  opensAt: "",
  closesAt: "",
  maxAttempts: "",
  kind: "CHAPTER",
  topicId: "",
  subjectId: "",
};

function SettingsFields({ values, errors, mode }: { values: TestSettingsValues; errors: Record<string, string>; mode: string }) {
  return (
    <>
      <TextField name="title" label="Test name" required defaultValue={values.title} error={errors.title} maxLength={150} className="sm:col-span-2" />
      <RadioGroup
        name="mode"
        label="Test type"
        required
        defaultValue={values.mode}
        error={errors.mode}
        className="sm:col-span-2"
        options={[
          { value: "EXAM", label: "Timed exam — answers after submit" },
          { value: "PRACTICE", label: "Practice — answer shown at once" },
        ]}
      />
      {mode === "EXAM" && (
        <TextField name="durationMin" label="Duration (minutes)" type="number" inputMode="numeric" required defaultValue={values.durationMin || "30"} error={errors.durationMin} />
      )}
      <TextField name="maxAttempts" label="Attempts allowed (empty = unlimited)" type="number" inputMode="numeric" defaultValue={values.maxAttempts} error={errors.maxAttempts} />
      <TextField name="marksPerQ" label="Marks per correct answer" type="number" inputMode="text" required defaultValue={values.marksPerQ} error={errors.marksPerQ} />
      <TextField name="negative" label="Negative marks per wrong answer (0 = none)" type="number" inputMode="text" required defaultValue={values.negative} error={errors.negative} />
      <TextField name="opensAt" label="Opens at (optional)" type="datetime-local" defaultValue={values.opensAt} error={errors.opensAt} />
      <TextField name="closesAt" label="Closes at (optional)" type="datetime-local" defaultValue={values.closesAt} error={errors.closesAt} />
      <TextArea
        name="instructions"
        label="Instructions for students (optional)"
        rows={3}
        maxLength={2000}
        defaultValue={values.instructions}
        error={errors.instructions}
        className="sm:col-span-2"
      />
    </>
  );
}

const KIND_OPTIONS = [
  { value: "CHAPTER", label: "Chapter test" },
  { value: "SUBJECT", label: "Subject test" },
  { value: "MOCK", label: "Full mock test" },
  { value: "PYQ", label: "Previous year paper" },
];

export type SyllabusChoices = { chapters: Option[]; subjects: Option[] };

/** What the test covers: one chapter, one subject, or the whole syllabus (mock / previous-year paper). */
function ClassifyFields({ values, errors, kind, choices }: { values: TestSettingsValues; errors: Record<string, string>; kind: string; choices: SyllabusChoices }) {
  return (
    <>
      <SelectField name="kind" label="Covers" required defaultValue={values.kind} options={KIND_OPTIONS} error={errors.kind} />
      {kind === "CHAPTER" && (
        <SelectField name="topicId" label="Chapter" required placeholder="Select chapter" defaultValue={values.topicId} options={choices.chapters} error={errors.topicId} />
      )}
      {kind === "SUBJECT" && (
        <SelectField name="subjectId" label="Subject" required placeholder="Select subject" defaultValue={values.subjectId} options={choices.subjects} error={errors.subjectId} />
      )}
      {(kind === "MOCK" || kind === "PYQ") && (
        <p className="self-end pb-3 text-xs text-ink-500">
          {kind === "MOCK" ? "Random questions are spread evenly across all subjects." : "Tip: create with 0 questions and hand-pick the paper’s questions."}
        </p>
      )}
    </>
  );
}

/** Tracks the selected test type (duration only for timed exams) and what it covers (chapter / subject select). */
function useMode(initial: string, initialKind: string) {
  const [mode, setMode] = useState(initial);
  const [kind, setKind] = useState(initialKind);
  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && t.name === "mode") setMode(t.value);
    if (t instanceof HTMLSelectElement && t.name === "kind") setKind(t.value);
  };
  return {
    mode,
    kind,
    onChange,
    reset: () => {
      setMode(initial);
      setKind(initialKind);
    },
  };
}

export function CreateTestForm({ course, choices }: { course: string; choices: SyllabusChoices }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createTest);
  const { mode, kind, onChange, reset } = useMode("EXAM", "CHAPTER");
  return (
    <form ref={formRef} onSubmit={onSubmit} onReset={reset} onChange={onChange} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="course" value={course} />
      <ClassifyFields values={EMPTY_SETTINGS} errors={errors} kind={kind} choices={choices} />
      <SettingsFields values={EMPTY_SETTINGS} errors={errors} mode={mode} />
      <div className="rounded-2xl bg-sand-100/70 p-4 sm:col-span-2">
        <p className="text-sm font-semibold text-ink-800">Questions</p>
        <p className="text-xs text-ink-500">Picked at random from the bank for what the test covers. You can hand-pick, remove or add more on the next screen.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <SelectField name="difficulty" label="Difficulty" options={[{ value: "", label: "Any" }, ...DIFFICULTY_OPTIONS]} />
          <TextField name="count" label="How many (0 = pick by hand)" type="number" inputMode="numeric" required defaultValue="20" error={errors.count} />
        </div>
      </div>      <div className="sm:col-span-2">
        <Checkbox name="publish" label="Publish now" hint="Students see it straight away. Leave unticked to review it first." />
      </div>
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="clipboard" className="h-4 w-4" /> Create test
        </Submit>
      </div>
    </form>
  );
}

export function EditTestForm({ id, values, choices }: { id: number; values: TestSettingsValues; choices: SyllabusChoices }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(updateTest, { reset: false });
  const { mode, kind, onChange } = useMode(values.mode, values.kind);
  return (
    <form ref={formRef} onSubmit={onSubmit} onChange={onChange} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="id" value={id} />
      <ClassifyFields values={values} errors={errors} kind={kind} choices={choices} />
      <SettingsFields values={values} errors={errors} mode={mode} />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>Save settings</Submit>
      </div>
    </form>
  );
}

export type PickerQuestion = { id: number; text: string; topic: string; difficulty: string };

/** Search the bank and tick questions to add to a test. */
export function QuestionPicker({ testId, questions, topics }: { testId: number; questions: PickerQuestion[]; topics: string[] }) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [pending, setPending] = useState(false);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return questions.filter((x) => (!topic || x.topic === topic) && (!needle || x.text.toLowerCase().includes(needle))).slice(0, 100);
  }, [q, topic, questions]);

  const toggle = (id: number) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  async function add() {
    if (picked.size === 0) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id", String(testId));
    picked.forEach((id) => fd.append("qid", String(id)));
    await addTestQuestions(fd);
    setPicked(new Set());
    setPending(false);
  }

  if (questions.length === 0) return <p className="text-sm text-ink-500">Every question in the bank is already in this test.</p>;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search question text…"
          aria-label="Search questions"
          className="min-w-0 flex-1 rounded-full border border-sand-300 bg-white px-4 py-2 text-sm focus:border-brand-500 focus:outline-none"
        />
        {topics.length > 1 && (
          <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Chapter" className="rounded-full border border-sand-300 bg-white px-3 py-2 text-sm">
            <option value="">All chapters</option>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
      </div>
      <ul className="mt-3 max-h-96 divide-y divide-sand-200 overflow-auto rounded-2xl border border-sand-200 bg-white">
        {shown.map((x) => (
          <li key={x.id}>
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-sand-100/60">
              <input type="checkbox" checked={picked.has(x.id)} onChange={() => toggle(x.id)} className="mt-0.5 h-4 w-4 accent-ink-900" />
              <span className="min-w-0 flex-1 text-sm text-ink-800">
                {x.text}
                <span className="mt-0.5 block text-xs text-ink-400">
                  {x.topic || "General"} · {x.difficulty.toLowerCase()}
                </span>
              </span>
            </label>
          </li>
        ))}
        {shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-500">No matching questions.</li>}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-500">
          {picked.size} selected{shown.length === 100 && " · showing first 100 — search to narrow"}
        </span>
        <button type="button" onClick={add} disabled={pending || picked.size === 0} className={buttonClass("ink", "px-5 py-2.5")}>
          <Icon name="plus" className="h-4 w-4" /> {pending ? "Adding…" : `Add ${picked.size || ""} to test`}
        </button>
      </div>
    </div>
  );
}

/* ---------- questions ---------- */

export type EditableQuestion = {
  id: number;
  topicId: number | null;
  textEn: string;
  textTa: string;
  options: { en: string; ta: string }[];
  answer: number;
  explanationEn: string;
  explanationTa: string;
  difficulty: string;
};

export function EditQuestionForm({ question: q, topics, onDone }: { question: EditableQuestion; topics: Option[]; onDone?: () => void }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(updateQuestion, { reset: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="id" value={q.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="topicId" label="Chapter" defaultValue={q.topicId ? String(q.topicId) : ""} options={[{ value: "", label: "No chapter (general)" }, ...topics]} error={errors.topicId} />
        <SelectField name="difficulty" label="Difficulty" defaultValue={q.difficulty} options={DIFFICULTY_OPTIONS} />
        <TextArea name="textEn" label="Question (English)" rows={2} defaultValue={q.textEn} />
        <TextArea name="textTa" label="Question (Tamil)" rows={2} defaultValue={q.textTa} />
      </div>
      {(["a", "b", "c", "d"] as const).map((l, i) => (
        <div key={l} className="grid gap-4 sm:grid-cols-2">
          <TextField name={`${l}_en`} label={`Option ${l.toUpperCase()} (English)`} defaultValue={q.options[i]?.en ?? ""} maxLength={500} />
          <TextField name={`${l}_ta`} label={`Option ${l.toUpperCase()} (Tamil)`} defaultValue={q.options[i]?.ta ?? ""} maxLength={500} />
        </div>
      ))}
      <RadioGroup name="answer" label="Correct answer" required defaultValue={"ABCD"[q.answer]} options={["A", "B", "C", "D"].map((v) => ({ value: v, label: v }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea name="explanationEn" label="Explanation (English)" rows={2} defaultValue={q.explanationEn} />
        <TextArea name="explanationTa" label="Explanation (Tamil)" rows={2} defaultValue={q.explanationTa} />
      </div>
      <FormMessage status={state.status} message={state.message} />
      <div className="flex flex-wrap gap-3">
        <Submit pending={pending}>Save question</Submit>
        {onDone && (
          <button type="button" onClick={onDone} className={buttonClass("outline")}>
            Close
          </button>
        )}
      </div>
    </form>
  );
}

/** "Edit" link that expands the edit form in place. */
export function EditQuestionToggle(props: { question: EditableQuestion; topics: Option[] }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
        Edit
      </button>
    );
  return (
    <div className="mt-3 w-full basis-full rounded-2xl border border-sand-300 bg-sand-100/50 p-4">
      <EditQuestionForm {...props} onDone={() => setOpen(false)} />
    </div>
  );
}

/* ---------- students, fees, doubts ---------- */

export type StudentValues = {
  id: number;
  name: string;
  phone: string;
  course: string;
  email: string;
  city: string;
  feeTotal: string;
  feeDueOn: string;
  adminNote: string;
};

export function StudentEditForm({ values, courses }: { values: StudentValues; courses: Option[] }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(updateStudent, { reset: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="id" value={values.id} />
      <TextField name="name" label="Full name" required defaultValue={values.name} error={errors.name} maxLength={100} />
      <TextField name="phone" label="Phone" type="tel" inputMode="tel" defaultValue={values.phone} error={errors.phone} maxLength={15} />
      <SelectField name="course" label="Course" required defaultValue={values.course} options={courses} error={errors.course} />
      <TextField name="city" label="Town / city" defaultValue={values.city} error={errors.city} maxLength={60} />
      <TextField name="email" label="Email" type="email" inputMode="email" defaultValue={values.email} error={errors.email} maxLength={120} />
      <TextField name="feeTotal" label="Total course fee (₹)" type="number" inputMode="numeric" defaultValue={values.feeTotal} error={errors.feeTotal} />
      <TextField name="feeDueOn" label="Next fee due date" type="date" defaultValue={values.feeDueOn} error={errors.feeDueOn} />
      <TextArea name="adminNote" label="Private note (only admins see this)" rows={3} maxLength={2000} defaultValue={values.adminNote} error={errors.adminNote} className="sm:col-span-2" />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>Save details</Submit>
      </div>
    </form>
  );
}

export function PaymentForm({ userId, today, balance }: { userId: number; today: string; balance: number }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(recordPayment);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="userId" value={userId} />
      <TextField name="amount" label="Amount (₹)" type="number" inputMode="numeric" required defaultValue={balance > 0 ? String(balance) : ""} error={errors.amount} />
      <TextField name="paidOn" label="Paid on" type="date" required defaultValue={today} error={errors.paidOn} />
      <SelectField
        name="method"
        label="Mode"
        defaultValue="CASH"
        options={[
          { value: "CASH", label: "Cash" },
          { value: "UPI", label: "UPI" },
          { value: "BANK", label: "Bank transfer" },
          { value: "CARD", label: "Card" },
        ]}
        error={errors.method}
      />
      <TextField name="reference" label="UPI / txn reference (optional)" defaultValue="" error={errors.reference} maxLength={100} />
      <TextField name="note" label="Note (e.g. 2nd instalment)" defaultValue="" error={errors.note} maxLength={200} />
      <TextField name="nextDueOn" label="Next due date (optional)" type="date" defaultValue="" error={errors.nextDueOn} />
      <div className="sm:col-span-2">
        <Checkbox name="clearDue" label="Fully paid — clear the due date" />
      </div>
      <div className="space-y-4 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="receipt" className="h-4 w-4" /> Save payment
        </Submit>
      </div>
    </form>
  );
}

export function AnswerDoubtForm({ id, answer }: { id: number; answer: string }) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(answerDoubt, { reset: false });
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3" noValidate>
      <input type="hidden" name="id" value={id} />
      <TextArea name="answer" label={answer ? "Edit reply" : "Your reply"} rows={3} maxLength={4000} defaultValue={answer} error={errors.answer} />
      <FormMessage status={state.status} message={state.message} />
      <Submit pending={pending}>
        <Icon name="chat" className="h-4 w-4" /> {answer ? "Update reply" : "Send reply"}
      </Submit>
    </form>
  );
}

/* ---------- leads ---------- */

const LEAD_STATUS_LABEL: Record<string, string> = {
  NEW: "New",
  PENDING: "Pending",
  CONTACTED: "Contacted",
  DEMO_DONE: "Demo done",
  JOINED: "Joined",
  CLOSED: "Closed / not interested",
};

/** Log a call: what was discussed, new status and when to call next. */
export function LeadNoteForm({
  kind,
  leadId,
  status,
  statuses,
  followUpOn,
}: {
  kind: "ENQUIRY" | "ENROLLMENT";
  leadId: number;
  status: string;
  statuses: readonly string[];
  followUpOn: string;
}) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(addLeadNote);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2" noValidate>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="leadId" value={leadId} />
      <TextArea
        name="text"
        label="What did you discuss?"
        rows={3}
        maxLength={2000}
        defaultValue=""
        error={errors.text}
        className="sm:col-span-2"
      />
      <SelectField
        name="status"
        label="Status"
        defaultValue=""
        options={[
          { value: "", label: `Keep (${LEAD_STATUS_LABEL[status] ?? status})` },
          ...statuses.filter((s) => s !== status).map((s) => ({ value: s, label: LEAD_STATUS_LABEL[s] ?? s })),
        ]}
        error={errors.status}
      />
      <TextField name="followUpOn" label={followUpOn ? "Change follow-up date" : "Call again on (optional)"} type="date" defaultValue="" error={errors.followUpOn} />
      {followUpOn && (
        <div className="sm:col-span-2">
          <Checkbox name="clearFollowUp" label="No more follow-up needed" />
        </div>
      )}
      <div className="space-y-3 sm:col-span-2">
        <FormMessage status={state.status} message={state.message} />
        <Submit pending={pending}>
          <Icon name="edit" className="h-4 w-4" /> Save note
        </Submit>
      </div>
    </form>
  );
}