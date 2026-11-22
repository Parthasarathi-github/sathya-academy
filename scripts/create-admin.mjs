// Creates (or resets) an admin login.
// Usage: npm run create-admin -- <username> "<Full Name>"
// A random password is printed once; you must change it on first login.
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { openDb } from "./db-env.mjs";

const [rawUsername, name] = process.argv.slice(2);
// Login lowercases the username, so store it lowercase too.
const username = rawUsername?.trim().toLowerCase();
if (!username || !name || !/^[a-z0-9._-]{3,30}$/.test(username)) {
  console.error('Usage: npm run create-admin -- <username> "<Full Name>"  (username: 3-30 of a-z 0-9 . _ -)');
  process.exit(1);
}

// Same format as src/lib/password.ts: scrypt$N$saltHex$hashHex
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const password = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const salt = randomBytes(16);
const hash = scryptSync(password.normalize("NFKC"), salt, 64, { N: 16384, r: 8, p: 1 });
const passwordHash = `scrypt$16384$${salt.toString("hex")}$${hash.toString("hex")}`;

// Prisma's SQLite adapter stores dates as ISO-8601 with "+00:00".
const now = new Date().toISOString().replace("Z", "+00:00");
const db = openDb();
const { rows } = await db.execute({ sql: "SELECT id FROM User WHERE username = ?", args: [username] });
const existing = rows[0];

if (existing) {
  await db.batch([
    {
      sql: "UPDATE User SET passwordHash = ?, name = ?, role = 'ADMIN', active = 1, mustChangePassword = 1, updatedAt = ? WHERE id = ?",
      args: [passwordHash, name, now, existing.id],
    },
    { sql: "DELETE FROM Session WHERE userId = ?", args: [existing.id] },
  ]);
  console.log(`Updated admin "${username}".`);
} else {
  await db.execute({
    sql: "INSERT INTO User (username, passwordHash, name, role, active, mustChangePassword, createdAt, updatedAt) VALUES (?, ?, ?, 'ADMIN', 1, 1, ?, ?)",
    args: [username, passwordHash, name, now, now],
  });
  console.log(`Created admin "${username}".`);
}
console.log(`Temporary password: ${password}\nLog in at /login and set a new password.`);
db.close();
