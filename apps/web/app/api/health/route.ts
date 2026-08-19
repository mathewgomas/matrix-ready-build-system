// apps/web/app/api/health/route.ts
import { NextResponse } from 'next/server';
import { apiClient } from '@repo/api-client';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    clientVersion: apiClient.version,
    upstream: apiClient.getBaseUrl(),
    timestamp: new Date().toISOString(),
  });
}
