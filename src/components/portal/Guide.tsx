import Link from "next/link";
import { Icon } from "@/components/icons";
import { Card, PageTitle } from "@/components/portal/PortalShell";
import type { HelpEntry } from "@/content/help";

export function Guide({
  title,
  subtitle,
  flow,
  pages,
}: {
  title: string;
  subtitle: string;
  flow: { step: string; text: string }[];
  pages: [string, HelpEntry][];
}) {
  return (
    <>
      <PageTitle title={title} subtitle={subtitle} />

      <Card tone="dark">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">The big picture</p>
        <ol className="mt-4 space-y-4">
          {flow.map((f, i) => (
            <li key={f.step} className="flex gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-400 text-sm font-bold text-ink-950">{i + 1}</span>
              <div>
                <p className="font-semibold text-white">{f.step}</p>
                <p className="text-sm text-white/70">{f.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <h2 className="mb-4 mt-10 font-display text-xl font-semibold text-ink-900">Every page</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {pages.map(([href, h]) => (
          <Card key={href} className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-ink-900">{h.title}</h3>
              <Link href={href} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">
                Open →
              </Link>
            </div>
            <p className="mt-1 text-sm text-ink-600">{h.purpose}</p>
            <ul className="mt-3 space-y-1 text-sm text-ink-700">
              {h.can.map((c) => (
                <li key={c} className="flex gap-2">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
            {h.links && h.links.length > 0 && (
              <p className="mt-3 text-xs text-ink-500">
                Linked with:{" "}
                {h.links.map((l, i) => (
                  <span key={l.href}>
                    {i > 0 && " · "}
                    <Link href={l.href} className="font-semibold text-brand-700 hover:underline">
                      {l.label}
                    </Link>
                  </span>
                ))}
              </p>
            )}
            {h.tip && <p className="mt-3 rounded-xl bg-gold-50 px-3 py-2 text-xs text-ink-700">💡 {h.tip}</p>}
          </Card>
        ))}
      </div>
    </>
  );
}
