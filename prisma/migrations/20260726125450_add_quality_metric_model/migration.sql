-- CreateTable
CREATE TABLE "QualityMetric" (
    "id" TEXT NOT NULL,
    "week" TEXT NOT NULL,
    "buildPass" BOOLEAN NOT NULL,
    "lintPass" BOOLEAN NOT NULL,
    "e2ePass" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QualityMetric_pkey" PRIMARY KEY ("id")
);
