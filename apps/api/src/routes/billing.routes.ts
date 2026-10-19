import { Router, Request, Response } from 'express';
import { updateSpendingLimitSchema } from '@repo/schemas';
import { BillingService } from '../services/billing.service.js';

export const billingRouter = Router();

billingRouter.get('/overview', async (_req: Request, res: Response) => {
  try {
    const overview = await BillingService.getBillingOverview();
    res.json(overview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve billing overview telemetry' });
  }
});

billingRouter.patch('/limit', async (req: Request, res: Response) => {
  try {
    const parsed = updateSpendingLimitSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid spending limit payload', details: parsed.error.format() });
      return;
    }
    const updated = await BillingService.updateSpendingLimit(parsed.data);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update spending limit' });
  }
});
