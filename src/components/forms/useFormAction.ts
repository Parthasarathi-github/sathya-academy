"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";

type BaseState = { status: "idle" | "success" | "error"; errors?: Record<string, string> };
type Action<S> = (prev: S, formData: FormData) => Promise<S>;

/**
 * Wraps useActionState so the form keeps the user's input when validation fails
 * (React would otherwise reset it) and clears only after a successful submit.
 */
export function useFormAction<S extends BaseState>(action: Action<S>, { reset = true }: { reset?: boolean } = {}) {
  const [state, formAction, pending] = useActionState<S, FormData>(action, { status: "idle" } as Awaited<S>);
  const formRef = useRef<HTMLFormElement>(null);

  // Edit forms pass reset: false so the saved values stay visible.
  useEffect(() => {
    if (reset && state.status === "success") formRef.current?.reset();
  }, [state, reset]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  /** Runs the action with prepared data (for forms that do extra client work first, e.g. a file upload). */
  function submit(formData: FormData) {
    startTransition(() => formAction(formData));
  }

  return { state, pending, formRef, onSubmit, submit, errors: state.errors ?? {} };
}
