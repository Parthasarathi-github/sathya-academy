"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Text = { title: string; text: string; enroll: string; login: string; close: string };

/** A button that looks like a normal "View" action but opens an "Enroll to unlock" popup. */
export function LockedButton({ children, className, enrollHref, t }: { children: ReactNode; className: string; enrollHref: string; t: Text }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && (
        <dialog
          ref={ref}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
          className="m-auto w-[calc(100%-2.5rem)] max-w-md overflow-hidden rounded-[1.75rem] bg-white p-0 text-left shadow-lift backdrop:bg-ink-950/60 backdrop:backdrop-blur-sm"
        >
          <div className="relative bg-ink-900 px-7 pb-7 pt-8 text-white">
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gold-400/25 blur-3xl" aria-hidden />
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <span className="sr-only">{t.close}</span>
              <Icon name="close" className="h-4 w-4" />
            </button>
            <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gold-400 text-ink-950">
              <Icon name="lock" className="h-5 w-5" />
            </span>
            <h2 className="relative mt-5 font-display text-2xl font-semibold">{t.title}</h2>
          </div>
          <div className="p-7">
            <p className="text-sm leading-relaxed text-ink-600">{t.text}</p>
            <div className="mt-6 grid gap-3">
              <Link
                href={enrollHref}
                className="flex items-center justify-center gap-2 rounded-full bg-gold-400 px-6 py-3.5 font-semibold text-ink-950 transition hover:bg-gold-300"
              >
                {t.enroll}
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                prefetch={false}
                className="flex items-center justify-center gap-2 rounded-full border border-sand-300 px-6 py-3.5 font-semibold text-ink-900 transition hover:border-ink-900/40"
              >
                <Icon name="user" className="h-4 w-4" />
                {t.login}
              </Link>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
