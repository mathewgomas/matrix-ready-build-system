◇ injected env (6) from ../../.env // tip: ⌘ enable debugging { debug: true }
-- CreateTable
CREATE TABLE "system_metric_snapshots" (
    "id" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "service_name" TEXT NOT NULL,
    "uptime_percent" DOUBLE PRECISION NOT NULL,
    "response_time_ms" INTEGER NOT NULL,
    "error_rate" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL,
    "active_users" INTEGER NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_metric_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_metric_aggregations" (
    "id" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "total_requests" INTEGER NOT NULL DEFAULT 0,
    "success_count" INTEGER NOT NULL DEFAULT 0,
    "failure_count" INTEGER NOT NULL DEFAULT 0,
    "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
    "completion_tokens" INTEGER NOT NULL DEFAULT 0,
    "latency_p50_ms" INTEGER NOT NULL,
    "latency_p95_ms" INTEGER NOT NULL,
    "total_cost_usd" DECIMAL(12,4) NOT NULL,
    "bucket_start_time" TIMESTAMP(3) NOT NULL,
    "bucket_end_time" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_metric_aggregations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_metric_aggregations" (
    "id" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "login_successes" INTEGER NOT NULL DEFAULT 0,
    "login_failures" INTEGER NOT NULL DEFAULT 0,
    "token_reuse_detections" INTEGER NOT NULL DEFAULT 0,
    "revoked_sessions" INTEGER NOT NULL DEFAULT 0,
    "csrf_failures" INTEGER NOT NULL DEFAULT 0,
    "bucket_start_time" TIMESTAMP(3) NOT NULL,
    "bucket_end_time" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_metric_aggregations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "system_metric_snapshots_environment_service_name_recorded_a_idx" ON "system_metric_snapshots"("environment", "service_name", "recorded_at");

-- CreateIndex
CREATE INDEX "ai_metric_aggregations_bucket_start_time_idx" ON "ai_metric_aggregations"("bucket_start_time");

-- CreateIndex
CREATE UNIQUE INDEX "ai_metric_aggregations_environment_provider_model_bucket_st_key" ON "ai_metric_aggregations"("environment", "provider", "model", "bucket_start_time");

-- CreateIndex
CREATE INDEX "security_metric_aggregations_bucket_start_time_idx" ON "security_metric_aggregations"("bucket_start_time");

-- CreateIndex
CREATE UNIQUE INDEX "security_metric_aggregations_environment_bucket_start_time_key" ON "security_metric_aggregations"("environment", "bucket_start_time");

