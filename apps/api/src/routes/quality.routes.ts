import { Router, Request, Response } from 'express';
import { QualityService } from '../services/quality.service.js';

export const qualityRouter = Router();

qualityRouter.get('/telemetry', async (_req: Request, res: Response) => {
  try {
    const payload = await QualityService.getQualityTelemetry();
    res.json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to retrieve quality telemetry' });
  }
});

qualityRouter.post('/incidents/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await QualityService.updateIncidentStatus(id, status);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to update incident status' });
  }
});

qualityRouter.post('/defects', async (req: Request, res: Response) => {
  try {
    const defect = await QualityService.createDefect(req.body);
    res.status(201).json(defect);
  } catch {
    res.status(500).json({ error: 'Failed to create defect' });
  }
});
