import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-otlp-http';

type SdkConfig = ConstructorParameters<typeof NodeSDK>[0];
type ExporterParam = NonNullable<SdkConfig>['traceExporter'];

const traceExporter = new OTLPTraceExporter({
  url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/traces',
});

export const otelSdk = new NodeSDK({
  serviceName: 'matrix-api',
  traceExporter: traceExporter as unknown as ExporterParam,
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': { enabled: false },
      '@opentelemetry/instrumentation-dns': { enabled: false },
    }),
  ],
});

otelSdk.start();

const shutdown = (): void => {
  otelSdk
    .shutdown()
    .then(() => process.exit(0))
    .catch((err: unknown) => {
      console.error('Error shutting down OpenTelemetry SDK', err);
      process.exit(1);
    });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
