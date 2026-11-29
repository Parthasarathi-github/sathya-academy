-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN "followUpOn" DATETIME;

-- AlterTable
ALTER TABLE "Enrollment" ADD COLUMN "followUpOn" DATETIME;

-- CreateTable
CREATE TABLE "LeadNote" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "leadId" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "LeadNote_kind_leadId_createdAt_idx" ON "LeadNote"("kind", "leadId", "createdAt");
