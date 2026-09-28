-- CreateEnum
CREATE TYPE "PolicyStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'ARCHIVED');

-- AlterTable
ALTER TABLE "GovernancePolicy" ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "status" "PolicyStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "updatedBy" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "PolicyRevision" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyApproval" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'SECURITY',
    "reviewerId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "comments" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyApproval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PolicyRevision_policyId_idx" ON "PolicyRevision"("policyId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyRevision_policyId_version_key" ON "PolicyRevision"("policyId", "version");

-- CreateIndex
CREATE INDEX "PolicyApproval_policyId_version_idx" ON "PolicyApproval"("policyId", "version");

-- CreateIndex
CREATE INDEX "PolicyApproval_reviewerId_idx" ON "PolicyApproval"("reviewerId");

-- CreateIndex
CREATE INDEX "GovernancePolicy_status_idx" ON "GovernancePolicy"("status");

-- CreateIndex
CREATE INDEX "GovernancePolicy_category_idx" ON "GovernancePolicy"("category");

-- AddForeignKey
ALTER TABLE "PolicyRevision" ADD CONSTRAINT "PolicyRevision_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "GovernancePolicy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyApproval" ADD CONSTRAINT "PolicyApproval_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "GovernancePolicy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
