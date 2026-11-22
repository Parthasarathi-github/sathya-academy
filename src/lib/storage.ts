import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Private folder outside /public: files are only served through an auth-checked route.
const MATERIALS_DIR = path.join(process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage"), "materials");

export const MAX_PDF_BYTES = 25 * 1024 * 1024;

const safePath = (storedName: string) => {
  if (!/^[\w-]+\.pdf$/.test(storedName)) throw new Error("Bad file name");
  return path.join(MATERIALS_DIR, storedName);
};

export async function savePdf(bytes: Uint8Array) {
  await mkdir(MATERIALS_DIR, { recursive: true });
  const storedName = `${randomUUID()}.pdf`;
  await writeFile(safePath(storedName), bytes);
  return storedName;
}

export const readPdf = (storedName: string) => readFile(safePath(storedName));

export const deletePdf = (storedName: string) => rm(safePath(storedName), { force: true });
