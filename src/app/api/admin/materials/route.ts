import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MAX_PDF_BYTES, checkUploadedPdf, cloudStorage, deletePdf, newPdfName, pdfUploadUrl, savePdf } from "@/lib/storage";

const tooBig = () => Response.json({ error: "PDF is larger than 25 MB." }, { status: 413 });

async function validTopic(value: unknown) {
  const topicId = Number(value);
  return Number.isInteger(topicId) && (await prisma.topic.findUnique({ where: { id: topicId } })) ? topicId : null;
}

/**
 * PDF upload (admin only).
 * - Cloud (R2): `?step=start` returns a short-lived upload link, the browser PUTs the file straight to R2
 *   (so Vercel's 4.5 MB request limit doesn't apply), then `?step=finish` checks the file and saves the record.
 * - Server disk: a single multipart POST with the file. `?step=start` answers `{ mode: "direct" }` so the form knows.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN" || user.mustChangePassword) return Response.json({ error: "Not allowed." }, { status: 403 });
  const step = new URL(request.url).searchParams.get("step");

  if (step === "start") {
    if (!cloudStorage()) return Response.json({ mode: process.env.VERCEL ? "unavailable" : "direct" });
    const { size } = await request.json().catch(() => ({ size: 0 }));
    if (Number(size) > MAX_PDF_BYTES) return tooBig();
    const storedName = newPdfName();
    return Response.json({ mode: "cloud", storedName, uploadUrl: pdfUploadUrl(storedName) });
  }

  if (step === "finish") {
    if (!cloudStorage()) return Response.json({ error: "Cloud storage is not set up." }, { status: 400 });
    const body = await request.json().catch(() => ({}));
    const storedName = String(body.storedName ?? "");
    if (!/^[\w-]+\.pdf$/.test(storedName)) return Response.json({ error: "Upload failed. Please try again." }, { status: 400 });
    const topicId = await validTopic(body.topicId);
    if (!topicId) {
      await deletePdf(storedName);
      return Response.json({ error: "Select a chapter." }, { status: 400 });
    }
    const check = await checkUploadedPdf(storedName);
    if ("error" in check) {
      await deletePdf(storedName);
      return Response.json({ error: check.error }, { status: 400 });
    }
    const title = String(body.title ?? "").trim().slice(0, 150) || String(body.fileName ?? "PDF").replace(/\.pdf$/i, "").slice(0, 150);
    await prisma.material.create({ data: { topicId, title, storedName, size: check.size } });
    return Response.json({ ok: true });
  }

  // Server-disk upload. Vercel has no permanent disk, so uploaded files would be lost there.
  if (cloudStorage() || process.env.VERCEL) return Response.json({ error: "PDF upload needs cloud storage (R2) on this server." }, { status: 503 });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_PDF_BYTES + 64 * 1024) return tooBig();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload failed. Please try again." }, { status: 400 });
  }
  const title = String(form.get("title") ?? "").trim().slice(0, 150);
  const file = form.get("file");

  const topicId = await validTopic(form.get("topicId"));
  if (!topicId) return Response.json({ error: "Select a chapter." }, { status: 400 });
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a PDF file." }, { status: 400 });
  if (file.size > MAX_PDF_BYTES) return tooBig();

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return Response.json({ error: "This file is not a PDF." }, { status: 400 });

  const storedName = await savePdf(bytes);
  await prisma.material.create({
    data: { topicId, title: title || file.name.replace(/\.pdf$/i, "").slice(0, 150), storedName, size: file.size },
  });
  return Response.json({ ok: true });
}
