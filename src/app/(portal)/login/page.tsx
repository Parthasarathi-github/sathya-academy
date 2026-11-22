import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { site } from "@/content/site";
import { Icon } from "@/components/icons";
import { LoginForm } from "@/components/portal/forms";
import { LogoMark } from "@/components/ui";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Login" };

async function RedirectIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : homeFor(user.role));
  return null;
}

const highlights = ["Recorded classes — watch anytime", "Question bank & online mock tests", "Track your progress"];

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>

      <aside className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-3">
          <LogoMark className="h-11 w-11" />
          <span className="font-display text-xl font-semibold">{site.name.en}</span>
        </Link>
        <div className="relative">
          <h2 className="font-display text-4xl font-semibold leading-tight">
            Your preparation,
            <br />
            <span className="italic text-gold-300">one login away.</span>
          </h2>
          <ul className="mt-8 space-y-3 text-white/70">
            {highlights.map((h) => (
              <li key={h} className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-gold-400/15 text-gold-300">
                  <Icon name="check" className="h-3.5 w-3.5" />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/40">Online coaching · TNPSC · SSC · RRB · Banking · Police · TET</p>
      </aside>

      <main className="flex flex-col justify-center px-5 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="flex items-center gap-3 lg:hidden">
            <LogoMark className="h-10 w-10" />
            <span className="font-display text-lg font-semibold text-ink-900">{site.name.en}</span>
          </Link>
          <h1 className="mt-10 font-display text-3xl font-semibold text-ink-900 lg:mt-0">Welcome back</h1>
          <p className="mt-2 text-sm text-ink-500">Students and staff log in here with the details shared by the academy.</p>
          <div className="mt-8">
            <LoginForm />
          </div>
          <p className="mt-8 text-sm text-ink-500">
            Not a student yet?{" "}
            <Link href="/en/enroll" className="font-semibold text-ink-900 underline-offset-4 hover:underline">
              Request a call back
            </Link>
          </p>
          <p className="mt-2 text-sm text-ink-500">
            Forgot password? Call us at{" "}
            <a href={`tel:${site.contact.phoneHref}`} className="font-semibold text-ink-900">
              {site.contact.phone}
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
