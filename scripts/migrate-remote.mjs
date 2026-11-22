// Creates/updates the tables on the online (Turso) database by running prisma/migrations in order.
// Usage (PowerShell):
//   $env:DATABASE_URL="libsql://<db>.turso.io"; $env:DATABASE_AUTH_TOKEN="<token>"; npm run db:migrate-remote
// Already-applied migrations are skipped, so it is safe to run again after adding new ones.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { openDb } from "./db-env.mjs";

const db = openDb();
await db.execute("CREATE TABLE IF NOT EXISTS _applied_migrations (name TEXT PRIMARY KEY, appliedAt TEXT NOT NULL)");
const done = new Set((await db.execute("SELECT name FROM _applied_migrations")).rows.map((r) => r.name));

const dir = path.join("prisma", "migrations");
const pending = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !done.has(d.name))
  .map((d) => d.name)
  .sort();

for (const name of pending) {
  const sql = readFileSync(path.join(dir, name, "migration.sql"), "utf8");
  await db.executeMultiple(`BEGIN;\n${sql}\nINSERT INTO _applied_migrations VALUES ('${name}', '${new Date().toISOString()}');\nCOMMIT;`);
  console.log(`Applied ${name}`);
}
console.log(pending.length ? `Done: ${pending.length} migration(s) applied.` : "Already up to date.");
db.close();
