import { formatDate } from "@/components/portal/admin-ui";
import { isRecent } from "@/lib/content";

type Notice = { id: number; title: string; body: string; createdAt: Date; pinned?: boolean };

const URL_RE = /(https?:\/\/[^\s]+)/g;

/** Plain text with clickable links (e.g. a meeting link in a notice). */
function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-brand-700 underline">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function NoticeList({ notices, action }: { notices: Notice[]; action?: (n: Notice) => React.ReactNode }) {
  return (
    <ul className="divide-y divide-sand-200">
      {notices.map((n) => (
        <li key={n.id} className="py-4 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                {n.title}
                {n.pinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold uppercase text-gold-300">📌 Pinned</span>
                )}
                {isRecent(n.createdAt, 3) && <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gold-600">New</span>}
              </p>
              <p className="mt-0.5 text-xs text-ink-400">{formatDate(n.createdAt)}</p>
            </div>
            {action?.(n)}
          </div>
          {n.body && (
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink-600">
              <Linkified text={n.body} />
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
