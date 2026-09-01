import { Router, Request, Response } from 'express';
import { createReleaseSchema } from '@repo/schemas';
import { ReleaseService } from '../services/release.service.js';

export const releaseRouter = Router();

releaseRouter.get('/governance', async (_req: Request, res: Response) => {
  try {
    const payload = await ReleaseService.getGovernanceTelemetry();
    res.json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve release governance telemetry' });
  }
});

releaseRouter.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = createReleaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid release payload', details: parsed.error.format() });
      return;
    }
    const release = await ReleaseService.createRelease(parsed.data);
    res.status(201).json(release);
  } catch {
    res.status(500).json({ error: 'Failed to create release' });
  }
});

releaseRouter.post('/:id/rollback', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const rolledBack = await ReleaseService.rollbackRelease(id);
    res.json(rolledBack);
  } catch {
    res.status(500).json({ error: 'Failed to rollback release' });
  }
});

releaseRouter.post('/:id/promote', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const promoted = await ReleaseService.promoteCanary(id);
    res.json(promoted);
  } catch {
    res.status(500).json({ error: 'Failed to promote canary' });
  }
});
