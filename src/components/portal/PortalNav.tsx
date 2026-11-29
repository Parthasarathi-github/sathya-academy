"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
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
