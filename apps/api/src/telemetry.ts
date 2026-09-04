import { initTelemetry } from '@repo/observability';

initTelemetry('matrix-api', process.env.npm_package_version || '1.3.0');
