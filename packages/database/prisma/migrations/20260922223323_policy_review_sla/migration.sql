/*
  Warnings:

  - The `stage` column on the `PolicyApproval` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `PolicyApproval` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `updatedAt` to the `PolicyApproval` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ApprovalStage" AS ENUM ('SECURITY', 'COMPLIANCE', 'LEGAL');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "PolicyApproval" ADD COLUMN     "assignedToId" TEXT,
ADD COLUMN     "dueDate" TIMESTAMP(3),
ADD COLUMN     "escalatedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
DROP COLUMN "stage",
ADD COLUMN     "stage" "ApprovalStage" NOT NULL DEFAULT 'SECURITY',
ALTER COLUMN "reviewerId" DROP NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "PolicyApproval_assignedToId_idx" ON "PolicyApproval"("assignedToId");

-- CreateIndex
CREATE INDEX "PolicyApproval_stage_status_idx" ON "PolicyApproval"("stage", "status");
