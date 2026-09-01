import { Router, Request, Response } from 'express';
import { FinOpsService } from '../services/finops.service.js';

export const finopsRouter = Router();

finopsRouter.get('/overview', async (_req: Request, res: Response) => {
  try {
    const overview = await FinOpsService.getOverview();
    res.json(overview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve FinOps overview telemetry' });
  }
});
