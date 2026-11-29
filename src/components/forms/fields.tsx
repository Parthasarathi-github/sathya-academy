import { useId, type ReactNode } from "react";

const inputClass =
  "mt-2 block w-full rounded-xl border border-sand-300 bg-white px-4 py-3 text-[15px] text-ink-900 shadow-[inset_0_1px_2px_rgb(8_36_41/0.04)] transition placeholder:text-ink-300 hover:border-sand-300 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-500/10";

const selectClass = `${inputClass} select-arrow appearance-none pr-11`;

type BaseProps = { name: string; label: string; error?: string; required?: boolean; className?: string };

function Wrapper({ id, label, error, required, className, children }: BaseProps & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-ink-800">
        {label}
        {required && <span className="text-gold-500"> *</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField(
  props: BaseProps & { type?: string; defaultValue?: string; autoComplete?: string; inputMode?: "numeric" | "tel" | "email" | "text"; maxLength?: number },
) {
  const { name, error, required, type = "text", defaultValue, autoComplete, inputMode, maxLength } = props;
  const id = `${name}-${useId()}`;
  return (
    <Wrapper {...props} id={id}>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
      />
    </Wrapper>
  );
}

export function TextArea(props: BaseProps & { defaultValue?: string; rows?: number; maxLength?: number }) {
  const { name, error, required, defaultValue, rows = 3, maxLength = 1000 } = props;
  const id = `${name}-${useId()}`;
  return (
    <Wrapper {...props} id={id}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        required={required}
        defaultValue={defaultValue}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
      />
    </Wrapper>
  );
}

export function SelectField(
  props: BaseProps & { options: { value: string; label: string }[]; placeholder?: string; defaultValue?: string },
) {
  const { name, error, required, options, placeholder, defaultValue } = props;
  const id = `${name}-${useId()}`;
  return (
    <Wrapper {...props} id={id}>
      <select
        id={id}
        name={name}
        required={required}
        defaultValue={defaultValue ?? ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={selectClass}
      >
        {placeholder !== undefined && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function RadioGroup(
  props: BaseProps & { options: { value: string; label: string }[]; defaultValue?: string },
) {
  const { name, label, error, required, options, defaultValue, className } = props;
  return (
    <fieldset className={className}>
      <legend className="block text-sm font-medium text-ink-800">
        {label}
        {required && <span className="text-gold-500"> *</span>}
      </legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-center gap-2.5 rounded-full border border-sand-300 bg-white px-4 py-2.5 text-sm text-ink-700 transition hover:border-ink-400 has-[:checked]:border-ink-900 has-[:checked]:bg-ink-900 has-[:checked]:text-white has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/20"
          >
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} required={required} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </fieldset>
  );
}

export function ConsentField({ label, error }: { label: string; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-ink-500">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 accent-ink-900" />
        <span>{label}</span>
      </label>
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

/** Hidden from humans; bots that fill it are ignored by the server action. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function FormMessage({ status, message }: { status: string; message?: string }) {
  if (!message) return null;
  const ok = status === "success";
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium ${ok ? "border-brand-200 bg-brand-50 text-brand-800" : "border-red-200 bg-red-50 text-red-700"}`}
    >
      {message}
    </p>
  );
}
