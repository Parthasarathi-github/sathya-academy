import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logout } from "@/app/portal-actions";
import { site } from "@/content/site";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, LogoMark } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { PageHelp } from "./PageHelp";
import { MobileMenu, PortalNav, type PortalNavItem } from "./PortalNav";

function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className={
          compact
            ? "grid h-10 w-10 place-items-center rounded-full border border-sand-200 bg-white text-ink-600 transition hover:text-ink-900"
            : "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
        }
        aria-label="Log out"
      >
        <Icon name="logout" className="h-5 w-5" />
        {!compact && "Log out"}
      </button>
    </form>
  );
}

async function UserCard({ tone }: { tone: "dark" | "light" }) {
  const user = await getCurrentUser();
  if (!user) return null;
  if (tone === "light")
    return (
      <span className="hidden sm:block">
        <Avatar name={user.name} size="sm" />
      </span>
    );
  return (
    <div className="flex items-center gap-3 px-2">
      <Avatar name={user.name} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
        <p className="truncate text-xs text-white/50">@{user.username}</p>
      </div>
    </div>
  );
}

export function PortalShell({
  title,
  items,
  mobileNav,
  children,
}: {
  title: string;
  items: PortalNavItem[];
  /** Students get app-style bottom tabs; admins get scrollable pills (more sections). */
  mobileNav: "bottom" | "pills";
  children: ReactNode;
}) {
  const brand = (dark: boolean) => (
    <Link href={items[0]?.href ?? "/"} className="flex items-center gap-3">
      <LogoMark className="h-9 w-9" />
      <span className="leading-tight">
        <span className={`block whitespace-nowrap font-display font-semibold ${dark ? "text-lg text-white" : "text-base text-ink-900 sm:text-lg"}`}>{site.name.en}</span>
        <span className={`block text-[11px] font-medium uppercase tracking-[0.16em] ${dark ? "text-gold-300" : "text-gold-600"}`}>{title}</span>
      </span>
    </Link>
  );

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      {/* Laptop / desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink-950 px-4 py-6 lg:flex print:hidden">
        <div className="px-2">{brand(true)}</div>
        <nav className="mt-10 flex-1" aria-label={`${title} navigation`}>
          <PortalNav items={items} variant="sidebar" />
        </nav>
        <div className="space-y-3 border-t border-white/10 pt-4">
          <Suspense fallback={<div className="h-10" />}>
            <UserCard tone="dark" />
          </Suspense>
          <LogoutButton />
        </div>
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 border-b border-sand-200 bg-paper/90 backdrop-blur lg:hidden print:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {brand(false)}
          <div className="flex items-center gap-2">
            <Suspense fallback={null}>
              <UserCard tone="light" />
            </Suspense>
            <LogoutButton compact />
            <MobileMenu items={items} title={title} />
          </div>
        </div>
        {mobileNav === "pills" && (
          <nav aria-label={`${title} navigation`}>
            <PortalNav items={items} variant="pills" />
          </nav>
        )}
      </header>

      <main className={`mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10 ${mobileNav === "bottom" ? "pb-28 lg:pb-10" : ""}`}>
        <Suspense fallback={null}>
          <PageHelp />
        </Suspense>
        {children}
      </main>

      {mobileNav === "bottom" && (
        <nav
          aria-label={`${title} navigation`}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
        >
          <PortalNav items={items} variant="bottom" />
        </nav>
      )}
    </div>
  );
}

/* ---------- page building blocks ---------- */

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "", tone = "light" }: { children: ReactNode; className?: string; tone?: "light" | "dark" }) {
  const toneClass = tone === "dark" ? "border-ink-900 bg-ink-950 text-white" : "border-sand-200 bg-white";
  return <section className={`rounded-3xl border p-5 shadow-soft sm:p-6 ${toneClass} ${className}`}>{children}</section>;
}

export function StatCard({ label, value, icon, hint }: { label: string; value: ReactNode; icon: IconName; hint?: string }) {
  return (
    <Card className="!p-4 sm:!p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-ink-500 sm:text-sm">{label}</p>
        <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 sm:grid">
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-semibold text-ink-900 sm:mt-3 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-ink-400 sm:text-xs">{hint}</p>}
    </Card>
  );
}

export function ComingSoon({ icon, title, points }: { icon: IconName; title: string; points: string[] }) {
  return (
    <Card className="grid place-items-center py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold-50 text-gold-600">
        <Icon name={icon} className="h-7 w-7" />
      </span>
      <h2 className="mt-5 font-display text-xl font-semibold text-ink-900">{title}</h2>
      <p className="mt-1 text-sm text-ink-500">This section is being built. Planned features:</p>
      <ul className="mt-5 space-y-2 text-left text-sm text-ink-600">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            {p}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 rounded-lg bg-sand-200" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-3xl bg-sand-100" />
        ))}
      </div>
      <div className="h-64 rounded-3xl bg-sand-100" />
    </div>
  );
}

export function ProgressBar({ value, label, tone = "brand", className = "" }: { value: number; label: string; tone?: "brand" | "gold" | "red"; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const bar = tone === "gold" ? "bg-gold-400" : tone === "red" ? "bg-red-500" : "bg-brand-500";
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-sand-200 ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full ${bar}`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function EmptyState({ icon, text, children }: { icon: IconName; text: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-3xl border border-dashed border-sand-300 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold-50 text-gold-600">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-3 max-w-sm text-sm text-ink-500">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
      ← {children}
    </Link>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-lg font-semibold text-ink-900">{children}</h2>
      {action}
    </div>
  );
}
