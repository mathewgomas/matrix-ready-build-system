/*
  Warnings:

  - A unique constraint covering the columns `[week]` on the table `QualityMetric` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "QualityMetric" ADD COLUMN     "buildStatus" TEXT,
ADD COLUMN     "commits" INTEGER,
ADD COLUMN     "coverage" DOUBLE PRECISION,
ADD COLUMN     "testStatus" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "QualityMetric_week_key" ON "QualityMetric"("week");
