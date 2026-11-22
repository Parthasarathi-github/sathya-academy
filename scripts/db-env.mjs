// Shared DB connection for scripts: uses DATABASE_URL / DATABASE_AUTH_TOKEN from the environment,
// falling back to the .env file (local "file:./dev.db").
import { createClient } from "@libsql/client";
import { existsSync, readFileSync } from "node:fs";

function fromEnvFile(key) {
  if (!existsSync(".env")) return undefined;
  const match = readFileSync(".env", "utf8").match(new RegExp(`^${key}\\s*=\\s*"?([^"\\r\\n]+)"?`, "m"));
  return match?.[1];
}

export function openDb() {
  const url = process.env.DATABASE_URL ?? fromEnvFile("DATABASE_URL") ?? "file:./dev.db";
  const authToken = process.env.DATABASE_AUTH_TOKEN ?? fromEnvFile("DATABASE_AUTH_TOKEN");
  console.log(`Database: ${url.startsWith("file:") ? url : url.replace(/^(\w+:\/\/[^/?]+).*/, "$1")}`);
  return createClient({ url, authToken });
}
