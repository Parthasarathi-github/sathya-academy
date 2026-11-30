"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

export type NavItem = { href: string; label: string; hint?: string; children?: NavItem[] };

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className={`h-3.5 w-3.5 ${className}`} aria-hidden>
      <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NavLinks({ items, linkClassName = "px-3 text-sm" }: { items: NavItem[]; linkClassName?: string }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const link = (
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center gap-1 whitespace-nowrap py-2 font-medium transition ${linkClassName} ${
              active ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
            }`}
          >
            {item.label}
            {item.children && <Chevron className="transition-transform duration-200 group-hover/dd:rotate-180" />}
            <span
              className={`absolute inset-x-2 -bottom-0.5 h-0.5 origin-left rounded-full bg-gold-400 transition-transform duration-300 ${
                active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
        if (!item.children) return <div key={item.href}>{link}</div>;
        const show =
          "invisible absolute top-full z-50 translate-y-2 opacity-0 transition duration-200 group-focus-within/dd:visible group-focus-within/dd:translate-y-0 group-focus-within/dd:opacity-100 group-hover/dd:visible group-hover/dd:translate-y-0 group-hover/dd:opacity-100";
        const groups = item.children.filter((c) => c.children?.length);
        if (groups.length > 0) {
          // Mega menu: spans the whole header row (the nearest positioned parent), one column per group.
          const extras = item.children.filter((c) => !c.children?.length);
          return (
            <div key={item.href} className="group/dd -my-4 py-4">
              {link}
              <div className={`${show} inset-x-5`}>
                <div className="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-lift">
                  <div className="grid gap-x-6 gap-y-6 p-6 sm:grid-cols-3 2xl:grid-cols-5">
                    {groups.map((g) => (
                      <div key={g.href} className="min-w-0">
                        <Link
                          href={g.href}
                          onClick={(e) => e.currentTarget.blur()}
                          className="block border-b border-sand-200 pb-2 text-sm font-semibold text-ink-900 transition hover:text-brand-700"
                        >
                          {g.label}
                        </Link>
                        <ul className="mt-2 space-y-0.5">
                          {g.children!.map((sub) => (
                            <li key={sub.href}>
                              <Link
                                href={sub.href}
                                onClick={(e) => e.currentTarget.blur()}
                                className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[13px] leading-snug text-ink-600 transition hover:bg-sand-100 hover:text-brand-700"
                              >
                                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-gold-400" />
                                {sub.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {extras.length > 0 && (
                    <div className="flex flex-wrap gap-4 border-t border-sand-200 bg-sand-100/60 px-6 py-3">
                      {extras.map((x) => (
                        <Link
                          key={x.href}
                          href={x.href}
                          onClick={(e) => e.currentTarget.blur()}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                        >
                          {x.label}
                          <Icon name="arrowRight" className="h-4 w-4" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }
        return (
          <div key={item.href} className="group/dd relative">
            {link}
            <div className={`${show} left-1/2 w-[22rem] -translate-x-1/2 pt-3`}>
              <ul className="overflow-hidden rounded-2xl border border-sand-200 bg-white p-2 shadow-lift">
                {item.children.map((child, i) => (
                  <li key={child.href}>
                    <Link
                      href={child.href}
                      onClick={(e) => e.currentTarget.blur()}
                      className={`flex flex-col rounded-xl px-4 py-2.5 transition hover:bg-sand-100 ${
                        i === item.children!.length - 1 && !child.hint ? "mt-1 border-t border-sand-200 pt-3 text-sm font-semibold text-brand-700" : ""
                      }`}
                    >
                      <span className={child.hint ? "text-sm font-semibold text-ink-900" : ""}>{child.label}</span>
                      {child.hint && <span className="mt-0.5 truncate text-xs text-ink-500">{child.hint}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function MobileMenu({ items, menuLabel, cta, className }: { items: NavItem[]; menuLabel: string; cta: NavItem; className: string }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="grid h-11 w-11 place-items-center rounded-full border border-sand-200 bg-white text-ink-900 transition hover:border-ink-900/30"
      >
        <span className="sr-only">{menuLabel}</span>
        <Icon name={open ? "close" : "menu"} className="h-5 w-5" />
      </button>
      {open && (
        <nav
          id="mobile-menu"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-7rem)] overflow-y-auto border-t border-sand-200 bg-paper shadow-lift"
        >
          <ul className="mx-auto flex max-w-6xl flex-col px-5 py-6">
            {items.map((item, i) => {
              const isOpen = expanded === item.href;
              return (
                <li key={item.href} className="border-b border-sand-200">
                  <div className="flex items-center justify-between">
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(pathname, item.href) ? "page" : undefined}
                      className="flex-1 py-4 font-display text-2xl text-ink-900 aria-[current=page]:text-brand-600"
                    >
                      {item.label}
                    </Link>
                    {item.children ? (
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.href)}
                        aria-expanded={isOpen}
                        aria-label={item.label}
                        className="grid h-10 w-10 place-items-center rounded-full border border-sand-200 bg-white text-ink-700"
                      >
                        <Chevron className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    ) : (
                      <span className="text-xs text-ink-300">0{i + 1}</span>
                    )}
                  </div>
                  {item.children && isOpen && (
                    <ul className="mb-4 space-y-1 rounded-2xl bg-white p-2 shadow-soft">
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setOpen(false)}
                            className={`block rounded-xl px-4 py-2.5 text-[15px] hover:bg-sand-100 ${
                              child.children?.length ? "font-semibold text-ink-900" : "font-medium text-ink-800"
                            }`}
                          >
                            {child.label}
                          </Link>
                          {child.children && child.children.length > 0 && (
                            <ul className="mb-2 ml-4 border-l border-sand-200 pl-2">
                              {child.children.map((sub) => (
                                <li key={sub.href}>
                                  <Link
                                    href={sub.href}
                                    onClick={() => setOpen(false)}
                                    className="block rounded-lg px-3 py-2 text-sm text-ink-600 hover:bg-sand-100 hover:text-brand-700"
                                  >
                                    {sub.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            <li className="pt-8">
              <Link
                href={cta.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-full bg-gold-400 px-6 py-4 font-semibold text-ink-950"
              >
                {cta.label}
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  const path = href.split("#")[0];
  // Home link ("/en") only matches exactly; others match their sub-pages too.
  return path.split("/").length === 2 ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}
