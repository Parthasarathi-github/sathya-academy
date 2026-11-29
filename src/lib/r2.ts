import { createHash, createHmac } from "node:crypto";

// Cloudflare R2 (S3-compatible) using presigned URLs signed with AWS Signature V4 — no SDK needed.

type Creds = { accessKeyId: string; secretAccessKey: string; host: string; bucket: string; region: string };

const env = () => ({
  accountId: process.env.R2_ACCOUNT_ID ?? "",
  accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  bucket: process.env.R2_BUCKET ?? "",
});

export const r2Enabled = () => {
  const e = env();
  return Boolean(e.accountId && e.accessKeyId && e.secretAccessKey && e.bucket);
};

const creds = (): Creds => {
  const e = env();
  return { ...e, host: `${e.accountId}.r2.cloudflarestorage.com`, region: "auto" };
};

const encode = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data).digest();
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** Builds a SigV4 query-string-signed URL. `path` must start with "/" (unencoded). Exported for tests. */
export function presign(
  c: Pick<Creds, "accessKeyId" | "secretAccessKey" | "host" | "region">,
  method: string,
  path: string,
  expiresIn: number,
  now = new Date(),
) {
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${c.region}/s3/aws4_request`;
  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${c.accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresIn),
    "X-Amz-SignedHeaders": "host",
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encode(k)}=${encode(query[k])}`)
    .join("&");
  const canonicalPath = path.split("/").map(encode).join("/");
  const canonical = [method, canonicalPath, canonicalQuery, `host:${c.host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${c.secretAccessKey}`, day), c.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return `https://${c.host}${canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/** Presigned URL for an object in our bucket (GET to read, PUT to upload, HEAD/DELETE from the server). */
export function r2Url(method: "GET" | "PUT" | "HEAD" | "DELETE", key: string, expiresIn = 300) {
  const c = creds();
  return presign(c, method, `/${c.bucket}/${key}`, expiresIn);
}
