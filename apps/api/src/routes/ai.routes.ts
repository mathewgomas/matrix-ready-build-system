import { Router, Request, Response } from 'express';
import { traceInferenceSchema } from '@repo/schemas';
import { InferenceService } from '../services/inference.service.js';

export const aiRouter = Router();

aiRouter.post('/trace', async (req: Request, res: Response) => {
  try {
    const parseResult = traceInferenceSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Invalid trace payload', details: parseResult.error.format() });
      return;
    }

    const record = await InferenceService.logTrace(parseResult.data);
    res.status(201).json(record);
  } catch {
    res.status(500).json({ error: 'Failed to record AI inference trace' });
  }
});

aiRouter.get('/quality/summary', async (_req: Request, res: Response) => {
  try {
    const summary = await InferenceService.getQualitySummary();
    res.json(summary);
  } catch {
    res.status(500).json({
      error: 'Failed to fetch AI quality summary',
    });
  }
});
