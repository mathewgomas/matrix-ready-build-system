import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

let sdkInstance: NodeSDK | null = null;

export function initTelemetry(serviceName: string, serviceVersion = '1.3.0'): void {
  if (sdkInstance) return;

  const resource = new Resource({
    [ATTR_SERVICE_NAME]: serviceName,
    [ATTR_SERVICE_VERSION]: serviceVersion,
    'deployment.environment': process.env.NODE_ENV || 'development',
  });

  const rawEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318';
  const otlpEndpoint = rawEndpoint.endsWith('/v1/traces')
    ? rawEndpoint
    : `${rawEndpoint.replace(/\/$/, '')}/v1/traces`;

  const exporter =
    process.env.OTEL_EXPORTER_TYPE === 'console'
      ? new ConsoleSpanExporter()
      : new OTLPTraceExporter({ url: otlpEndpoint });

  const spanProcessor = new BatchSpanProcessor(exporter);

  sdkInstance = new NodeSDK({
    resource,
    spanProcessor,
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': { enabled: false },
        '@opentelemetry/instrumentation-dns': { enabled: false },
        '@opentelemetry/instrumentation-http': { enabled: true },
        '@opentelemetry/instrumentation-express': { enabled: true },
      }),
    ],
  });

  sdkInstance.start();

  process.on('SIGTERM', () => {
    sdkInstance?.shutdown().finally(() => process.exit(0));
  });
}
