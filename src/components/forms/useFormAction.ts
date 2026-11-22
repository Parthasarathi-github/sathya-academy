"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";

type BaseState = { status: "idle" | "success" | "error"; errors?: Record<string, string> };
type Action<S> = (prev: S, formData: FormData) => Promise<S>;

/**
 * Wraps useActionState so the form keeps the user's input when validation fails
 * (React would otherwise reset it) and clears only after a successful submit.
 */
export function useFormAction<S extends BaseState>(action: Action<S>) {
  const [state, formAction, pending] = useActionState<S, FormData>(action, { status: "idle" } as Awaited<S>);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return { state, pending, formRef, onSubmit, errors: state.errors ?? {} };
}
