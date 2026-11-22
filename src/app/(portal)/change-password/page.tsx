import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { ChangePasswordForm } from "@/components/portal/forms";
import { LogoMark } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set your password" };

async function Guard() {
  const user = await requireUser(undefined, { allowPasswordChange: true });
  return (
    <p className="mt-2 text-sm text-ink-500">
      Hi {user.name}, {user.mustChangePassword ? "please set your own password before continuing." : "you can change your password here."}
    </p>
  );
}

export default function ChangePasswordPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-sand-200 bg-white p-6 shadow-lift sm:p-10">
        <div className="flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-50 text-gold-600">
            <Icon name="lock" className="h-5 w-5" />
          </span>
        </div>
        <h1 className="mt-6 font-display text-2xl font-semibold text-ink-900">Set your password</h1>
        <Suspense fallback={<p className="mt-2 h-5" />}>
          <Guard />
        </Suspense>
        <div className="mt-8">
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}
