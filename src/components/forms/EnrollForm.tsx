"use client";

import { useSearchParams } from "next/navigation";
import { submitEnrollment } from "@/app/actions";
import type { Dictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { ArrowIcon, buttonClass } from "../ui";
import { ConsentField, FormMessage, Honeypot, SelectField, TextArea, TextField } from "./fields";
import { useFormAction } from "./useFormAction";

type Option = { value: string; label: string };

type Props = {
  lang: Locale;
  t: Pick<Dictionary, "form">;
  courseOptions: Option[];
  defaultCourse?: string;
};

/** Pre-selects the course from `?course=slug` (links from course pages). Must be inside <Suspense>. */
export function EnrollFormFromQuery(props: Omit<Props, "defaultCourse">) {
  const course = useSearchParams().get("course") ?? undefined;
  const valid = props.courseOptions.some((o) => o.value === course);
  return <EnrollForm key={course} {...props} defaultCourse={valid ? course : undefined} />;
}

export function EnrollForm({ lang, t, courseOptions, defaultCourse }: Props) {
  const { state, pending, formRef, onSubmit, errors } = useFormAction(submitEnrollment);
  const f = t.form;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="relative space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label={f.name} required autoComplete="name" maxLength={100} error={errors.name} />
        <TextField name="phone" label={f.phone} type="tel" inputMode="tel" required autoComplete="tel" maxLength={15} error={errors.phone} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="email" label={f.email} type="email" inputMode="email" autoComplete="email" maxLength={200} error={errors.email} />
        <TextField name="qualification" label={f.qualification} required maxLength={100} error={errors.qualification} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="dateOfBirth" label={f.dob} type="date" autoComplete="bday" error={errors.dateOfBirth} />
        <SelectField
          name="gender"
          label={f.gender}
          placeholder={f.selectGender}
          options={[
            { value: "male", label: f.genders.male },
            { value: "female", label: f.genders.female },
            { value: "other", label: f.genders.other },
          ]}
          error={errors.gender}
        />
      </div>
      <TextArea name="address" label={f.address} rows={2} error={errors.address} />
      <SelectField
        name="course"
        label={f.course}
        required
        placeholder={f.selectCourse}
        options={courseOptions}
        defaultValue={defaultCourse}
        error={errors.course}
      />
      <ConsentField label={f.consent} error={errors.consent} />
      <FormMessage status={state.status} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className={buttonClass("gold", "w-full py-4 text-base")}
      >
        {pending ? f.submitting : f.submitEnroll}
        {!pending && <ArrowIcon />}
      </button>
    </form>
  );
}
