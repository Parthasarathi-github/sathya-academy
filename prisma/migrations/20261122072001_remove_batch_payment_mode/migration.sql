/*
  Warnings:

  - You are about to drop the column `mode` on the `Enquiry` table. All the data in the column will be lost.
  - You are about to drop the column `batch` on the `Enrollment` table. All the data in the column will be lost.
  - You are about to drop the column `mode` on the `Enrollment` table. All the data in the column will be lost.
  - You are about to drop the column `paymentReference` on the `Enrollment` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Enquiry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "age" INTEGER,
    "city" TEXT,
    "course" TEXT NOT NULL,
    "qualification" TEXT,
    "message" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Enquiry" ("age", "city", "course", "createdAt", "id", "language", "message", "name", "phone", "qualification", "status", "updatedAt") SELECT "age", "city", "course", "createdAt", "id", "language", "message", "name", "phone", "qualification", "status", "updatedAt" FROM "Enquiry";
DROP TABLE "Enquiry";
ALTER TABLE "new_Enquiry" RENAME TO "Enquiry";
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");
CREATE TABLE "new_Enrollment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "dateOfBirth" DATETIME,
    "gender" TEXT,
    "address" TEXT,
    "qualification" TEXT,
    "course" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Enrollment" ("address", "course", "createdAt", "dateOfBirth", "email", "gender", "id", "language", "name", "phone", "qualification", "status", "updatedAt") SELECT "address", "course", "createdAt", "dateOfBirth", "email", "gender", "id", "language", "name", "phone", "qualification", "status", "updatedAt" FROM "Enrollment";
DROP TABLE "Enrollment";
ALTER TABLE "new_Enrollment" RENAME TO "Enrollment";
CREATE INDEX "Enrollment_status_createdAt_idx" ON "Enrollment"("status", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
