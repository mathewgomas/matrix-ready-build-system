import { Router, Request, Response } from 'express';
import { createIncidentSchema, updateIncidentStatusSchema } from '@repo/schemas';
import { ReliabilityService } from '../services/reliability.service.js';

export const reliabilityRouter = Router();

reliabilityRouter.get('/overview', async (_req: Request, res: Response) => {
  try {
    const overview = await ReliabilityService.getOverview();
    res.json(overview);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve reliability overview telemetry' });
  }
});

reliabilityRouter.post('/incidents', async (req: Request, res: Response) => {
  try {
    const parsed = createIncidentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid incident payload', details: parsed.error.format() });
      return;
    }
    const incident = await ReliabilityService.createIncident(parsed.data);
    res.status(201).json(incident);
  } catch {
    res.status(500).json({ error: 'Failed to declare incident' });
  }
});

reliabilityRouter.patch('/incidents/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsed = updateIncidentStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid incident update payload', details: parsed.error.format() });
      return;
    }
    const updated = await ReliabilityService.updateIncidentStatus(id, parsed.data);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update incident status' });
  }
});
