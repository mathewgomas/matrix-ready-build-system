import { Response, NextFunction } from 'express';
import { prisma } from '@repo/database';
import { TraceableRequest } from './tracingMiddleware.js';
import { finopsCostTotal, finopsTokensTotal, finopsRequestsTotal } from '../metrics.js';

interface RateCardCache {
  [model: string]: {
    provider: string;
    inputCostPer1k: number;
    outputCostPer1k: number;
  };
}

let rateCardCache: RateCardCache = {};
let lastCacheRefresh = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute

async function getRateCards(): Promise<RateCardCache> {
  const now = Date.now();
  if (now - lastCacheRefresh > CACHE_TTL_MS || Object.keys(rateCardCache).length === 0) {
    try {
      const cards = await prisma.modelRateCard.findMany();
      rateCardCache = cards.reduce((acc, card) => {
        acc[card.model] = {
          provider: card.provider,
          inputCostPer1k: card.inputCostPer1k,
          outputCostPer1k: card.outputCostPer1k,
        };
        return acc;
      }, {} as RateCardCache);
      lastCacheRefresh = now;
    } catch {
      // Retain existing cache if DB lookup fails
    }
  }
  return rateCardCache;
}

export interface FinOpsRequest extends TraceableRequest {
  tenantId?: string;
  recordCost?: (params: {
    model: string;
    promptTokens: number;
    completionTokens: number;
    tenantId?: string;
  }) => Promise<number>;
}

export function finopsMiddleware(req: FinOpsRequest, res: Response, next: NextFunction): void {
  const tenantId = (req.headers['x-tenant-id'] as string) || req.tenantId || 'default-tenant';

  req.tenantId = tenantId;

  req.recordCost = async ({ model, promptTokens, completionTokens, tenantId: overrideTenant }) => {
    const activeTenant = overrideTenant || req.tenantId || 'default-tenant';
    const cards = await getRateCards();
    const rate = cards[model] || {
      provider: 'unknown',
      inputCostPer1k: 0.002,
      outputCostPer1k: 0.006,
    };

    const inputCost = (promptTokens / 1000) * rate.inputCostPer1k;
    const outputCost = (completionTokens / 1000) * rate.outputCostPer1k;
    const totalCost = Number((inputCost + outputCost).toFixed(6));

    // 1. Prometheus metric updates
    finopsCostTotal.inc({ tenant: activeTenant, provider: rate.provider, model }, totalCost);
    finopsTokensTotal.inc(
      { tenant: activeTenant, provider: rate.provider, model, type: 'prompt' },
      promptTokens
    );
    finopsTokensTotal.inc(
      { tenant: activeTenant, provider: rate.provider, model, type: 'completion' },
      completionTokens
    );
    finopsRequestsTotal.inc({ tenant: activeTenant, provider: rate.provider, model }, 1);

    // 2. Async persistence to database
    prisma.costUsage
      .create({
        data: {
          tenantId: activeTenant,
          model,
          promptTokens,
          completionTokens,
          totalCost,
        },
      })
      .catch((err) => console.error('[FinOps] Failed to persist cost usage:', err));

    return totalCost;
  };

  next();
}
