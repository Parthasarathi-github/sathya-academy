"use client";

import { submitEnquiry } from "@/app/actions";
import type { Dictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { ArrowIcon, buttonClass } from "../ui";
import { ConsentField, FormMessage, Honeypot, SelectField, TextArea, TextField } from "./fields";
import { useFormAction } from "./useFormAction";

type Props = {
  lang: Locale;
  t: Pick<Dictionary, "form">;
  courseOptions: { value: string; label: string }[];
  defaultCourse?: string;
  showMessage?: boolean;
};

export function EnquiryForm({ lang, t, courseOptions, defaultCourse, showMessage = false }: Props) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(submitEnquiry);
  const f = t.form;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="relative space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <Honeypot />
      <TextField name="name" label={f.name} required autoComplete="name" maxLength={100} error={errors.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="phone" label={f.phone} type="tel" inputMode="tel" required autoComplete="tel" maxLength={15} error={errors.phone} />
        <TextField name="age" label={f.age} type="number" inputMode="numeric" error={errors.age} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="city" label={f.city} autoComplete="address-level2" maxLength={100} error={errors.city} />
        <TextField name="qualification" label={f.qualification} maxLength={100} error={errors.qualification} />
      </div>
      <SelectField
        name="course"
        label={f.course}
        required
        placeholder={f.selectCourse}
        options={courseOptions}
        defaultValue={defaultCourse}
        error={errors.course}
      />
      {showMessage && <TextArea name="message" label={f.message} error={errors.message} />}
      <ConsentField label={f.consent} error={errors.consent} />
      <FormMessage status={state.status} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className={buttonClass("ink", "w-full py-4 text-base")}
      >
        {pending ? f.submitting : f.submitEnquiry}
        {!pending && <ArrowIcon />}
      </button>
    </form>
  );
}
