"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";

/** `bottom: false` hides an item from the 5-slot mobile tab bar (still shown in the sidebar). */
export type PortalNavItem = { href: string; label: string; icon: IconName; bottom?: boolean };

function isActive(pathname: string, href: string, rootHref: string) {
  return href === rootHref ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

type NavProps = { items: PortalNavItem[]; variant: "sidebar" | "bottom" | "pills" };

// usePathname() isn't known while prerendering dynamic routes (e.g. /student/videos/[id]),
// so render the links without a highlight first and stream the active state in.
export function PortalNav(props: NavProps) {
  return (
    <Suspense fallback={<NavList {...props} pathname="" />}>
      <ActiveNav {...props} />
    </Suspense>
  );
}

function ActiveNav(props: NavProps) {
  return <NavList {...props} pathname={usePathname() ?? ""} />;
}

function NavList({ items, variant, pathname }: NavProps & { pathname: string }) {
  const root = items[0]?.href ?? "/";

  if (variant === "sidebar") {
    return (
      <ul className="space-y-1">
        {items.map((item) => {
          const active = isActive(pathname, item.href, root);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={item.icon} className={`h-5 w-5 ${active ? "text-gold-300" : ""}`} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  if (variant === "bottom") {
    const tabs = items.filter((i) => i.bottom !== false);
    return (
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((item) => {
          const active = isActive(pathname, item.href, root);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${active ? "text-ink-900" : "text-ink-400"}`}
              >
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${active ? "bg-gold-100 text-gold-600" : ""}`}>
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <span className="max-w-full truncate px-1">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return <PillNav items={items} pathname={pathname} root={root} />;
}

function PillNav({ items, pathname, root }: { items: PortalNavItem[]; pathname: string; root: string }) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  return (
    <ul ref={listRef} className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:px-6">
      {items.map((item) => {
        const active = isActive(pathname, item.href, root);
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                active ? "bg-ink-900 text-white" : "border border-sand-200 bg-white text-ink-600"
              }`}
            >
              <Icon name={item.icon} className="h-4 w-4" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile "Menu" button: opens a grid of every section so any page is one tap away. */
export function MobileMenu({ items, title }: { items: PortalNavItem[]; title: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid h-10 w-10 place-items-center rounded-full border border-sand-200 bg-white text-ink-700 transition hover:text-ink-900"
        aria-label="Open menu"
        aria-haspopup="dialog"
      >
        <Icon name="menu" className="h-5 w-5" />
      </button>
      {open && (
        <dialog
          ref={ref}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
          aria-label={`${title} menu`}
          className="mb-0 mt-auto w-full max-w-none rounded-t-[1.75rem] bg-paper p-0 shadow-lift backdrop:bg-ink-950/50 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-[1.75rem]"
        >
          <div className="flex items-center justify-between px-5 pb-2 pt-5">
            <p className="font-display text-lg font-semibold text-ink-900">{title} menu</p>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="grid h-9 w-9 place-items-center rounded-full bg-sand-100 text-ink-600 transition hover:text-ink-900"
              aria-label="Close menu"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>
          <MenuGrid items={items} onPick={() => ref.current?.close()} />
        </dialog>
      )}
    </>
  );
}

function MenuGrid({ items, onPick }: { items: PortalNavItem[]; onPick: () => void }) {
  const pathname = usePathname() ?? "";
  const root = items[0]?.href ?? "/";
  return (
    <ul className="grid grid-cols-3 gap-2 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:grid-cols-4">
      {items.map((item) => {
        const active = isActive(pathname, item.href, root);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onPick}
              aria-current={active ? "page" : undefined}
              className={`flex h-full flex-col items-center gap-2 rounded-2xl border px-2 py-3.5 text-center text-xs font-medium transition ${
                active ? "border-ink-900 bg-ink-900 text-white" : "border-sand-200 bg-white text-ink-700 hover:border-sand-300"
              }`}
            >
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${active ? "bg-white/10 text-gold-300" : "bg-gold-50 text-gold-600"}`}>
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
