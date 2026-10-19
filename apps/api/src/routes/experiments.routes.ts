import { Router, Request, Response } from 'express';
import { trafficAllocationSchema } from '@repo/schemas';
import { ExperimentsService } from '../services/experiments.service.js';

export const experimentsRouter = Router();

experimentsRouter.get('/overview', async (_req: Request, res: Response) => {
  try {
    const overview = await ExperimentsService.getOverview();
    res.json(overview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve experimentation overview' });
  }
});

experimentsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const experiment = await ExperimentsService.getById(req.params.id);

    if (!experiment) {
      res.status(404).json({ error: 'Experiment not found' });
      return;
    }

    res.json(experiment);
  } catch (error) {
    console.error('Experiment lookup failed:', error);

    res.status(500).json({
      error: 'Failed to retrieve experiment details',
    });
  }
});

experimentsRouter.patch('/:id/traffic', async (req: Request, res: Response) => {
  try {
    const parsed = trafficAllocationSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid traffic allocation payload', details: parsed.error.format() });
      return;
    }
    const result = await ExperimentsService.updateTraffic(req.params.id, parsed.data);
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to update variant traffic allocation' });
  }
});
