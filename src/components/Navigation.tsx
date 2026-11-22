"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

type NavItem = { href: string; label: string };

export function NavLinks({ items, linkClassName = "px-3 text-sm" }: { items: NavItem[]; linkClassName?: string }) {
  const pathname = usePathname();
  return (
    <>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`group relative whitespace-nowrap py-2 font-medium transition ${linkClassName} ${
              active ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
            }`}
          >
            {item.label}
            <span
              className={`absolute inset-x-2 -bottom-0.5 h-0.5 origin-left rounded-full bg-gold-400 transition-transform duration-300 ${
                active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </Link>
        );
      })}
    </>
  );
}

export function MobileMenu({ items, menuLabel, cta, className }: { items: NavItem[]; menuLabel: string; cta: NavItem; className: string }) {
  const [open, setOpen] = useState(false);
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
            {items.map((item, i) => (
              <li key={item.href} className="border-b border-sand-200">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className="flex items-center justify-between py-4 font-display text-2xl text-ink-900 aria-[current=page]:text-brand-600"
                >
                  {item.label}
                  <span className="text-xs text-ink-300">0{i + 1}</span>
                </Link>
              </li>
            ))}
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
  // Home link ("/en") only matches exactly; others match their sub-pages too.
  return href.split("/").length === 2 ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
