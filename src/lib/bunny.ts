import "server-only";
import { createHash } from "node:crypto";

// Bunny Stream: admin uploads straight from the browser (TUS), students watch through a signed, expiring embed.

const env = () => ({
  libraryId: process.env.BUNNY_LIBRARY_ID ?? "",
  apiKey: process.env.BUNNY_API_KEY ?? "",
  tokenKey: process.env.BUNNY_TOKEN_KEY ?? "",
});

export const bunnyEnabled = () => {
  const e = env();
  return Boolean(e.libraryId && e.apiKey);
};

const API = "https://video.bunnycdn.com/library";
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Accepts a Bunny video ID or any Bunny URL that contains it (embed / play / dashboard link). */
export function bunnyId(input: string): string | null {
  const match = input.trim().match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return match ? match[0].toLowerCase() : null;
}

async function api(path: string, init: RequestInit = {}) {
  const { libraryId, apiKey } = env();
  const res = await fetch(`${API}/${libraryId}${path}`, {
    ...init,
    headers: { AccessKey: apiKey, Accept: "application/json", "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Bunny ${res.status}`);
  return res.status === 204 ? null : res.json();
}

/** Creates an empty video in the library and returns what the browser needs to upload into it (valid 6 hours). */
export async function createUpload(title: string) {
  const { libraryId, apiKey } = env();
  const video = (await api("/videos", { method: "POST", body: JSON.stringify({ title }) })) as { guid: string };
  const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
  return { libraryId, videoId: video.guid, expire, signature: sha256(libraryId + apiKey + expire + video.guid) };
}

export async function videoExists(guid: string) {
  if (!GUID.test(guid)) return false;
  try {
    await api(`/videos/${guid}`);
    return true;
  } catch {
    return false;
  }
}

export async function deleteBunnyVideo(guid: string) {
  if (!GUID.test(guid)) return;
  await api(`/videos/${guid}`, { method: "DELETE" }).catch(() => {});
}

const STATUS: Record<number, string> = {
  0: "Waiting for upload",
  1: "Uploaded",
  2: "Processing",
  3: "Processing",
  4: "Ready",
  5: "Failed",
  6: "Upload failed",
  7: "Processing",
  8: "Ready",
};

/** Status of the latest videos in the library (one API call), keyed by video ID. */
export async function latestStatuses(): Promise<Map<string, { label: string; progress: number; ready: boolean }>> {
  if (!bunnyEnabled()) return new Map();
  try {
    const list = (await api("/videos?page=1&itemsPerPage=100&orderBy=date")) as { items: { guid: string; status: number; encodeProgress: number }[] };
    return new Map(
      list.items.map((v) => [v.guid, { label: STATUS[v.status] ?? "Processing", progress: v.encodeProgress ?? 0, ready: v.status === 4 || v.status === 8 }]),
    );
  } catch {
    return new Map();
  }
}

/** Player URL. With a token key set (Bunny → Security → Token authentication), the link stops working after 4 hours. */
export function bunnyEmbedUrl(guid: string) {
  const { libraryId, tokenKey } = env();
  const params = new URLSearchParams({ autoplay: "false", preload: "true", responsive: "true" });
  if (tokenKey) {
    const expires = Math.floor(Date.now() / 1000) + 4 * 3600;
    params.set("token", sha256(tokenKey + guid + expires));
    params.set("expires", String(expires));
  }
  return `https://player.mediadelivery.net/embed/${libraryId}/${guid}?${params}`;
}

/** Player URL for any class: signed Bunny embed, or privacy-enhanced YouTube embed for older classes. */
export function videoEmbedUrl(video: { provider: string; key: string }) {
  return video.provider === "BUNNY"
    ? bunnyEmbedUrl(video.key)
    : `https://www.youtube-nocookie.com/embed/${video.key}?rel=0&modestbranding=1&playsinline=1&fs=0&iv_load_policy=3`;
}
