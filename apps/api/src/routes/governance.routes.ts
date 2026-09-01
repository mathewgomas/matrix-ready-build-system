import { Router, Request, Response } from 'express';
import { reviewPromptInputSchema } from '@repo/schemas';
import { GovernanceService } from '../services/governance.service.js';

export const governanceRouter = Router();

governanceRouter.get('/overview', async (_req: Request, res: Response) => {
  try {
    const overview = await GovernanceService.getOverview();
    res.json(overview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve governance overview telemetry' });
  }
});

governanceRouter.patch('/reviews/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = reviewPromptInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review payload', details: parsed.error.format() });
      return;
    }
    const updated = await GovernanceService.reviewPrompt(id, parsed.data);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update prompt review' });
  }
});

governanceRouter.patch('/policies/:id/toggle', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isEnabled } = req.body as { isEnabled: boolean };
    const updated = await GovernanceService.togglePolicy(id, Boolean(isEnabled));
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to toggle governance policy' });
  }
});
