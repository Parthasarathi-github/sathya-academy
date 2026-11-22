import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MAX_PDF_BYTES, savePdf } from "@/lib/storage";

// PDF upload goes through a route handler (not a server action) so the large-body limit
// applies only here, and only after the admin session has been checked.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN" || user.mustChangePassword) return Response.json({ error: "Not allowed." }, { status: 403 });
  // Vercel has no permanent disk, so uploaded files would be lost.
  if (process.env.VERCEL) return Response.json({ error: "PDF upload is not available in the demo version." }, { status: 503 });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_PDF_BYTES + 64 * 1024) return Response.json({ error: "PDF is larger than 25 MB." }, { status: 413 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload failed. Please try again." }, { status: 400 });
  }
  const topicId = Number(form.get("topicId"));
  const title = String(form.get("title") ?? "").trim().slice(0, 150);
  const file = form.get("file");

  if (!Number.isInteger(topicId) || !(await prisma.topic.findUnique({ where: { id: topicId } }))) {
    return Response.json({ error: "Select a topic." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a PDF file." }, { status: 400 });
  if (file.size > MAX_PDF_BYTES) return Response.json({ error: "PDF is larger than 25 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return Response.json({ error: "This file is not a PDF." }, { status: 400 });

  const storedName = await savePdf(bytes);
  await prisma.material.create({
    data: { topicId, title: title || file.name.replace(/\.pdf$/i, "").slice(0, 150), storedName, size: file.size },
  });
  return Response.json({ ok: true });
}
