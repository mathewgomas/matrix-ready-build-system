import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter, BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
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

  // Default to ConsoleSpanExporter for local verification in Sprint 1
  const spanProcessor = new BatchSpanProcessor(new ConsoleSpanExporter());

  sdkInstance = new NodeSDK({
    resource,
    spanProcessor,
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': { enabled: false }, // suppress noisy filesystem events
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
