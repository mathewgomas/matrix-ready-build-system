import 'dotenv/config';
import pg from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { trace, SpanStatusCode } from '@opentelemetry/api';

export * from './repositories/governance.repository.js';

const { Pool } = (pg as any).default || pg;

const tracer = trace.getTracer('prisma');

function createExtendedClient(baseClient: PrismaClient) {
  return baseClient.$extends({
    name: 'prisma-telemetry',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const spanName = `prisma.${model}.${operation}`;

          return tracer.startActiveSpan(spanName, async (span) => {
            span.setAttribute('db.system', 'postgresql');
            span.setAttribute('db.model', model);
            span.setAttribute('db.operation', operation);

            if (args) {
              try {
                const sanitized = JSON.parse(JSON.stringify(args));
                if (sanitized.data && typeof sanitized.data === 'object') {
                  const sensitiveKeys = [
                    'password',
                    'token',
                    'secret',
                    'apikey',
                    'key',
                    'hash',
                    'prompt',
                  ];
                  for (const k of Object.keys(sanitized.data)) {
                    if (sensitiveKeys.some((s) => k.toLowerCase().includes(s))) {
                      sanitized.data[k] = '[REDACTED]';
                    }
                  }
                }
                const rawStatement = `${operation} ${model} ${JSON.stringify(sanitized)}`;
                const statement =
                  rawStatement.length > 500 ? `${rawStatement.slice(0, 497)}...` : rawStatement;
                span.setAttribute('db.statement', statement);
              } catch {
                span.setAttribute('db.statement', `${operation} ${model}`);
              }
            }

            try {
              const result = await query(args);
              span.setStatus({ code: SpanStatusCode.OK });
              return result;
            } catch (error) {
              span.recordException(error as Error);
              span.setStatus({
                code: SpanStatusCode.ERROR,
                message: (error as Error).message,
              });
              throw error;
            } finally {
              span.end();
            }
          });
        },
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createExtendedClient>;

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined;
  pool: pg.Pool | undefined;
};

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/matrix_zqsq?schema=public';

const pool =
  globalForPrisma.pool ??
  new Pool({
    connectionString,
    ssl:
      connectionString?.includes('render.com') || process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : undefined,
  });

const adapter = new PrismaPg(pool);

const baseClient = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

export const prisma: ExtendedPrismaClient =
  globalForPrisma.prisma ?? createExtendedClient(baseClient);

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
  globalForPrisma.pool = pool;
}

export * from '@prisma/client';
