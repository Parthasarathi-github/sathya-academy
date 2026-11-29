-- CreateTable
CREATE TABLE "Subject" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "course" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'REGULAR',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Unit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "subjectId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Unit_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaterialView" (
    "userId" INTEGER NOT NULL,
    "materialId" INTEGER NOT NULL,
    "openedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("userId", "materialId"),
    CONSTRAINT "MaterialView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MaterialView_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudyPlanItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "course" TEXT NOT NULL,
    "startsOn" DATETIME NOT NULL,
    "endsOn" DATETIME NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "topicId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudyPlanItem_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Test" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "course" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'CHAPTER',
    "topicId" INTEGER,
    "subjectId" INTEGER,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL DEFAULT '',
    "mode" TEXT NOT NULL DEFAULT 'EXAM',
    "durationMin" INTEGER,
    "marksPerQ" REAL NOT NULL DEFAULT 1,
    "negative" REAL NOT NULL DEFAULT 0,
    "opensAt" DATETIME,
    "closesAt" DATETIME,
    "maxAttempts" INTEGER,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "ownerId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Test_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Test_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Test_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Test" ("closesAt", "course", "createdAt", "durationMin", "id", "instructions", "marksPerQ", "maxAttempts", "mode", "negative", "opensAt", "ownerId", "published", "title", "topicId") SELECT "closesAt", "course", "createdAt", "durationMin", "id", "instructions", "marksPerQ", "maxAttempts", "mode", "negative", "opensAt", "ownerId", "published", "title", "topicId" FROM "Test";
DROP TABLE "Test";
ALTER TABLE "new_Test" RENAME TO "Test";
CREATE INDEX "Test_course_createdAt_idx" ON "Test"("course", "createdAt");
CREATE INDEX "Test_ownerId_idx" ON "Test"("ownerId");
CREATE TABLE "new_Topic" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "course" TEXT NOT NULL,
    "unitId" INTEGER,
    "title" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Topic_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Topic" ("course", "createdAt", "id", "position", "title") SELECT "course", "createdAt", "id", "position", "title" FROM "Topic";
DROP TABLE "Topic";
ALTER TABLE "new_Topic" RENAME TO "Topic";
CREATE INDEX "Topic_course_position_idx" ON "Topic"("course", "position");
CREATE INDEX "Topic_unitId_idx" ON "Topic"("unitId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Subject_course_position_idx" ON "Subject"("course", "position");

-- CreateIndex
CREATE INDEX "Unit_subjectId_position_idx" ON "Unit"("subjectId", "position");

-- CreateIndex
CREATE INDEX "MaterialView_materialId_idx" ON "MaterialView"("materialId");

-- CreateIndex
CREATE INDEX "StudyPlanItem_course_startsOn_idx" ON "StudyPlanItem"("course", "startsOn");

-- Data: put existing chapters under a "General" subject/unit per course; course-wide tests become mocks.
INSERT INTO "Subject" ("course", "title", "kind", "position", "createdAt")
  SELECT DISTINCT "course", 'General', 'REGULAR', 1, strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now') FROM "Topic";
INSERT INTO "Unit" ("subjectId", "title", "position", "createdAt")
  SELECT "id", 'General', 1, strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now') FROM "Subject";
UPDATE "Topic" SET "unitId" = (
  SELECT u."id" FROM "Unit" u JOIN "Subject" s ON s."id" = u."subjectId" WHERE s."course" = "Topic"."course"
);
UPDATE "Test" SET "kind" = 'MOCK' WHERE "topicId" IS NULL;
