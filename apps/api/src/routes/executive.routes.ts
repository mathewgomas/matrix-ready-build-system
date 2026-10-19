import { Router, Request, Response } from 'express';
import { ExecutiveService } from '../services/executive.service.js';

export const executiveRouter = Router();

executiveRouter.get('/telemetry', async (_req: Request, res: Response) => {
  try {
    const payload = await ExecutiveService.getLatestTelemetry();
    res.json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve executive telemetry' });
  }
});
