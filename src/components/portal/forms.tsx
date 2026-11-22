"use client";

import { useState } from "react";
import { changePassword, createStudent, login, resetStudentPassword, type PortalFormState } from "@/app/portal-actions";
import { FormMessage, SelectField, TextField } from "@/components/forms/fields";
import { useFormAction } from "@/components/forms/useFormAction";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui";

function SubmitButton({ pending, children, className = "w-full" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={pending} className={buttonClass("ink", className)}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function LoginForm() {
  const { state, pending, formRef, onSubmit } = useFormAction(login);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      <TextField name="username" label="Username" required autoComplete="username" maxLength={30} />
      <TextField name="password" label="Password" type="password" required autoComplete="current-password" maxLength={100} />
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton pending={pending}>
        <Icon name="lock" className="h-4 w-4" /> Log in
      </SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(changePassword);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-5" noValidate>
      <TextField name="current" label="Current (temporary) password" type="password" required autoComplete="current-password" error={errors.current} />
      <TextField name="next" label="New password" type="password" required autoComplete="new-password" error={errors.next} />
      <TextField name="confirm" label="Confirm new password" type="password" required autoComplete="new-password" error={errors.confirm} />
      <FormMessage status={state.status} message={state.message} />
      <SubmitButton pending={pending}>Save password</SubmitButton>
    </form>
  );
}

/* ---------- admin ---------- */

function CredentialsCard({ credentials, loginUrl }: { credentials: NonNullable<PortalFormState["credentials"]>; loginUrl: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Hi ${credentials.name}, welcome to the academy!\n\nLogin: ${loginUrl}\nUsername: ${credentials.username}\nPassword: ${credentials.password}\n\nYou will be asked to set a new password on first login.`;

  return (
    <div role="status" className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
      <p className="text-sm font-semibold text-brand-800">Share these login details with {credentials.name}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-ink-500">Username</dt>
        <dd className="font-mono font-semibold text-ink-900">{credentials.username}</dd>
        <dt className="text-ink-500">Password</dt>
        <dd className="font-mono font-semibold text-ink-900">{credentials.password}</dd>
      </dl>
      <p className="mt-3 text-xs text-ink-500">The password is shown only once. The student must change it on first login.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
          className={buttonClass("outline", "px-4 py-2.5")}
        >
          {copied ? "Copied" : "Copy message"}
        </button>
        {credentials.phone && (
          <a
            href={`https://wa.me/91${credentials.phone}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("gold", "px-4 py-2.5")}
          >
            Send on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

export function CreateStudentForm({
  courseOptions,
  loginUrl,
  defaults = {},
}: {
  courseOptions: { value: string; label: string }[];
  loginUrl: string;
  defaults?: { name?: string; phone?: string; course?: string };
}) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(createStudent);
  return (
    <div className="space-y-5">
      <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField name="name" label="Student name" required error={errors.name} maxLength={100} defaultValue={defaults.name} />
        <TextField name="phone" label="Mobile number" type="tel" inputMode="tel" required error={errors.phone} maxLength={14} defaultValue={defaults.phone} />
        <SelectField
          name="course"
          label="Course"
          required
          placeholder="Select course"
          options={courseOptions}
          error={errors.course}
          defaultValue={courseOptions.some((o) => o.value === defaults.course) ? defaults.course : undefined}
        />
        <TextField name="username" label="Username (optional — defaults to mobile number)" error={errors.username} maxLength={30} />
        <div className="sm:col-span-2">
          <SubmitButton pending={pending} className="w-full sm:w-auto">
            <Icon name="plus" className="h-4 w-4" /> Create student
          </SubmitButton>
        </div>
      </form>
      {state.status === "error" && state.message && <FormMessage status="error" message={state.message} />}
      {state.credentials && <CredentialsCard credentials={state.credentials} loginUrl={loginUrl} />}
    </div>
  );
}

/** Small one-click admin button posting { id, ...extra } to a server action, with optional confirm. */
export function AdminAction({
  action,
  id,
  extra = {},
  confirmText,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  id: number;
  extra?: Record<string, string>;
  confirmText?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} onSubmit={(e) => confirmText && !confirm(confirmText) && e.preventDefault()}>
      <input type="hidden" name="id" value={id} />
      {Object.entries(extra).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
        {children}
      </button>
    </form>
  );
}

export function ResetPasswordButton({ id, loginUrl }: { id: number; loginUrl: string }) {
  const { state, pending, onSubmit } = useFormAction(resetStudentPassword);
  return (
    <div>
      <form
        onSubmit={(e) => {
          if (!confirm("Reset this student's password? They will be logged out.")) return e.preventDefault();
          onSubmit(e);
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button type="submit" disabled={pending} className="text-xs font-semibold text-ink-600 underline-offset-2 hover:text-ink-900 hover:underline">
          {pending ? "Resetting…" : "Reset password"}
        </button>
      </form>
      {state.status === "error" && <p className="mt-1 text-xs text-red-600">{state.message}</p>}
      {state.credentials && (
        <div className="mt-3">
          <CredentialsCard credentials={state.credentials} loginUrl={loginUrl} />
        </div>
      )}
    </div>
  );
}
