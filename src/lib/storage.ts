import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { r2Enabled, r2Url } from "@/lib/r2";

// PDFs live either in Cloudflare R2 (when R2_* env vars are set — needed on Vercel) or in a private
// folder on the server disk outside /public. Either way students only reach them through auth-checked routes.
const MATERIALS_DIR = path.join(process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage"), "materials");

export const MAX_PDF_BYTES = 25 * 1024 * 1024;
export const cloudStorage = r2Enabled;

const checkName = (storedName: string) => {
  if (!/^[\w-]+\.pdf$/.test(storedName)) throw new Error("Bad file name");
  return storedName;
};
const safePath = (storedName: string) => path.join(MATERIALS_DIR, checkName(storedName));
const objectKey = (storedName: string) => `materials/${checkName(storedName)}`;

export const newPdfName = () => `${randomUUID()}.pdf`;

export async function savePdf(bytes: Uint8Array) {
  await mkdir(MATERIALS_DIR, { recursive: true });
  const storedName = newPdfName();
  await writeFile(safePath(storedName), bytes);
  return storedName;
}

export const readPdf = (storedName: string) => readFile(safePath(storedName));

/** Short-lived link the browser uploads the PDF to directly (R2 only). */
export const pdfUploadUrl = (storedName: string) => r2Url("PUT", objectKey(storedName), 15 * 60);

/** Short-lived link to read the PDF (R2 only). */
export const pdfReadUrl = (storedName: string) => r2Url("GET", objectKey(storedName), 10 * 60);

/** After a direct upload: confirms the object exists, is a PDF and within the size limit. Returns its size. */
export async function checkUploadedPdf(storedName: string): Promise<{ size: number } | { error: string }> {
  const res = await fetch(r2Url("GET", objectKey(storedName), 60), { headers: { Range: "bytes=0-4" }, cache: "no-store" });
  if (!res.ok) return { error: "Upload did not reach storage. Please try again." };
  const head = new TextDecoder().decode(new Uint8Array(await res.arrayBuffer()));
  const size = Number(res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length") ?? 0);
  if (head !== "%PDF-") return { error: "This file is not a PDF." };
  if (size > MAX_PDF_BYTES) return { error: "PDF is larger than 25 MB." };
  return { size };
}

export async function deletePdf(storedName: string) {
  if (r2Enabled()) {
    await fetch(r2Url("DELETE", objectKey(storedName), 60), { method: "DELETE" }).catch(() => {});
    return;
  }
  await rm(safePath(storedName), { force: true });
}
