import { prisma } from '@repo/database';

function startOfHour(date: Date) {
  const d = new Date(date);
  d.setMinutes(0, 0, 0);
  return d;
}

function endOfHour(date: Date) {
  const d = startOfHour(date);
  d.setHours(d.getHours() + 1);
  return d;
}

export async function aggregateSecurityMetrics() {
  const bucketStart = startOfHour(new Date());
  const bucketEnd = endOfHour(new Date());

  const events = await prisma.auditEvent.groupBy({
    by: ['action'],
    where: {
      createdAt: {
        gte: bucketStart,
        lt: bucketEnd,
      },
    },
    _count: true,
  });

  const counts: Record<string, number> = {};

  for (const event of events) {
    counts[event.action] = event._count;
  }

  await prisma.securityMetricAggregation.upsert({
    where: {
      environment_bucketStartTime: {
        environment: 'production',
        bucketStartTime: bucketStart,
      },
    },
    update: {
      loginSuccesses: counts.LOGIN_SUCCESS ?? 0,
      loginFailures: counts.LOGIN_FAILED ?? 0,
      tokenReuseDetections: counts.TOKEN_REUSE_DETECTED ?? 0,
      revokedSessions: (counts.SESSION_REVOKED ?? 0) + (counts.SESSION_REVOKED_ALL ?? 0),
      csrfFailures: counts.CSRF_FAILURE ?? 0,
    },
    create: {
      environment: 'production',
      loginSuccesses: counts.LOGIN_SUCCESS ?? 0,
      loginFailures: counts.LOGIN_FAILED ?? 0,
      tokenReuseDetections: counts.TOKEN_REUSE_DETECTED ?? 0,
      revokedSessions: (counts.SESSION_REVOKED ?? 0) + (counts.SESSION_REVOKED_ALL ?? 0),
      csrfFailures: counts.CSRF_FAILURE ?? 0,
      bucketStartTime: bucketStart,
      bucketEndTime: bucketEnd,
    },
  });

  console.log('✅ Security metrics aggregated');
}
