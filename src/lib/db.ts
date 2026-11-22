import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Works with a local file ("file:./dev.db") and with Turso ("libsql://…" + DATABASE_AUTH_TOKEN).
function createClient() {
  const adapter = new PrismaLibSql({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return new PrismaClient({ adapter });
}

// Reuse one client across hot reloads in development, but replace it after `prisma generate`
// (a regenerated client is a new class, and the old instance would miss new tables).
const cached = globalForPrisma.prisma;
export const prisma = cached instanceof PrismaClient ? cached : createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
