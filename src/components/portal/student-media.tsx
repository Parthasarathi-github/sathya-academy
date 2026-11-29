"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

const corners = ["left-[5%] top-[8%]", "right-[5%] top-[8%]", "right-[5%] bottom-[20%]", "left-[5%] bottom-[20%]", "left-1/3 top-1/2"];

/** Moving name/phone watermark so screen recordings can be traced back to the student. */
function Watermark({ text }: { text: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % corners.length), 12_000);
    return () => clearInterval(t);
  }, []);
  return (
    <span aria-hidden className={`pointer-events-none absolute z-10 select-none whitespace-nowrap rounded bg-black/20 px-2 py-0.5 text-[11px] font-semibold text-white/55 transition-all duration-1000 sm:text-xs ${corners[i]}`}>
      {text}
    </span>
  );
}

export function VideoPlayer({ src, title, watermark }: { src: string; title: string; watermark: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // The player's own fullscreen is blocked (no "fullscreen" in allow): it would hide the watermark. Ours wraps the overlay too.
  async function toggleFull() {
    if (document.fullscreenElement) return document.exitFullscreen();
    await box.current?.requestFullscreen?.().catch(() => {});
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {});
  }

  return (
    <div>
      <div ref={box} onContextMenu={(e) => e.preventDefault()} className={`relative overflow-hidden bg-black ${full ? "h-full w-full" : "aspect-video rounded-2xl"}`}>
        <iframe
          src={src}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full"
        />
        <Watermark text={watermark} />
        <button
          type="button"
          onClick={toggleFull}
          className="absolute right-2 top-2 z-20 rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-black/70"
        >
          {full ? "Exit full screen" : "Full screen"}
        </button>
      </div>
    </div>
  );
}

type PdfDoc = import("pdfjs-dist").PDFDocumentProxy;
type PdfTask = import("pdfjs-dist").PDFDocumentLoadingTask;

/** Renders the PDF page by page onto canvases (no download/print button), with a watermark drawn on each page. */
export function PdfViewer({ url, watermark }: { url: string; watermark: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let doc: PdfDoc | null = null;
    let task: PdfTask | null = null;
    let observer: IntersectionObserver | null = null;
    const root = container.current;
    if (!root) return;

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const link = await fetch(`${url}?link=1`, { cache: "no-store" });
        if (!link.ok) throw new Error("No access");
        const { url: fileUrl } = (await link.json()) as { url: string };
        if (cancelled) return;
        task = pdfjs.getDocument({ url: fileUrl, withCredentials: fileUrl.startsWith("/") });
        doc = await task.promise;
        if (cancelled) return;
        setPageCount(doc.numPages);
        setStatus("ready");

        const rendered = new Set<number>();
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const n = Number((entry.target as HTMLElement).dataset.page);
              if (entry.isIntersecting && !rendered.has(n)) {
                rendered.add(n);
                renderPage(n, entry.target as HTMLElement).catch(() => {});
              }
            }
          },
          { rootMargin: "800px 0px" },
        );

        const width = root.clientWidth;
        const firstView = (await doc.getPage(1)).getViewport({ scale: 1 });
        const aspect = String(firstView.width / firstView.height);
        for (let n = 1; n <= doc.numPages; n++) {
          const slot = document.createElement("div");
          slot.dataset.page = String(n);
          slot.className = "relative mx-auto mb-3 bg-white shadow-soft";
          slot.style.width = "100%";
          slot.style.aspectRatio = aspect;
          root.appendChild(slot);
          observer.observe(slot);
        }

        async function renderPage(n: number, slot: HTMLElement) {
          if (!doc || cancelled) return;
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = "100%";
          canvas.style.height = "auto";
          await page.render({ canvas, viewport }).promise;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.save();
            ctx.globalAlpha = 0.13;
            ctx.fillStyle = "#082429";
            ctx.font = `600 ${Math.round(canvas.width / 26)}px sans-serif`;
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(-Math.PI / 6);
            ctx.textAlign = "center";
            for (let y = -canvas.height; y <= canvas.height; y += canvas.height / 4) ctx.fillText(watermark, 0, y);
            ctx.restore();
          }
          slot.style.aspectRatio = "";
          slot.replaceChildren(canvas);
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    // Discourage Ctrl+P / Ctrl+S on this page.
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["p", "s"].includes(e.key.toLowerCase())) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener("keydown", onKey);
      root.replaceChildren();
      task?.destroy();
    };
  }, [url, watermark]);

  return (
    <div onContextMenu={(e) => e.preventDefault()} className="select-none print:hidden">
      {status === "loading" && <p className="py-10 text-center text-sm text-ink-500">Loading PDF…</p>}
      {status === "error" && (
        <p className="flex items-center justify-center gap-2 py-10 text-sm text-red-600">
          <Icon name="close" className="h-4 w-4" /> Could not open this PDF. Please refresh or try later.
        </p>
      )}
      {status === "ready" && <p className="mb-3 text-xs text-ink-500">{pageCount} page(s)</p>}
      <div ref={container} className="mx-auto max-w-3xl" />
    </div>
  );
}
