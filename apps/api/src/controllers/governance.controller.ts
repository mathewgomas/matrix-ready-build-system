import { Request, Response, NextFunction } from 'express';
import {
  governanceService,
  violationService,
  reviewService,
  auditService,
  metricService,
} from '../services/governance/index.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    email?: string;
  };
}

export class GovernanceController {
  // --- Policies ---
  async listPolicies(_req: Request, res: Response, next: NextFunction) {
    try {
      const policies = await governanceService.listPolicies();
      res.status(200).json({ success: true, data: policies });
    } catch (err) {
      next(err);
    }
  }

  async createPolicy(req: Request, res: Response, next: NextFunction) {
    try {
      const policy = await governanceService.createPolicy(req.body);
      res.status(201).json({ success: true, data: policy });
    } catch (err) {
      next(err);
    }
  }

  // --- Violations ---
  async listViolations(req: Request, res: Response, next: NextFunction) {
    try {
      const { policyId, severity, actorEmail } = req.query;

      if (typeof policyId === 'string') {
        const violations = await violationService.violationsByPolicy(policyId);
        res.status(200).json({ success: true, data: violations });
        return;
      }

      if (typeof severity === 'string') {
        const violations = await violationService.violationsBySeverity(severity);
        res.status(200).json({ success: true, data: violations });
        return;
      }

      if (typeof actorEmail === 'string') {
        const violations = await violationService.violationsByActor(actorEmail);
        res.status(200).json({ success: true, data: violations });
        return;
      }

      const violations = await violationService.listViolations();
      res.status(200).json({ success: true, data: violations });
    } catch (err) {
      next(err);
    }
  }

  async recordViolation(req: Request, res: Response, next: NextFunction) {
    try {
      const violation = await violationService.createViolation(req.body);
      res.status(201).json({ success: true, data: violation });
    } catch (err) {
      next(err);
    }
  }

  // --- Reviews ---
  async listReviews(_req: Request, res: Response, next: NextFunction) {
    try {
      const reviews = await reviewService.listReviews();
      res.status(200).json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  }

  async listPendingReviews(_req: Request, res: Response, next: NextFunction) {
    try {
      const reviews = await reviewService.pendingReviews();
      res.status(200).json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  }

  async approveReview(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authReq = req as AuthenticatedRequest;
      const reviewerEmail = authReq.user?.email || authReq.body?.reviewerEmail || 'system@local';
      const result = await reviewService.approveReview(id, reviewerEmail);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async rejectReview(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authReq = req as AuthenticatedRequest;
      const reviewerEmail = authReq.user?.email || authReq.body?.reviewerEmail || 'system@local';
      const result = await reviewService.rejectReview(id, reviewerEmail);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // --- Audits & Metrics ---
  async listAudits(req: Request, res: Response, next: NextFunction) {
    try {
      const framework = req.query.framework as string | undefined;
      if (framework) {
        const latest = await auditService.latestAudit(framework);
        res.status(200).json({ success: true, data: latest ? [latest] : [] });
        return;
      }
      const audits = await auditService.listAudits();
      res.status(200).json({ success: true, data: audits });
    } catch (err) {
      next(err);
    }
  }

  async getMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const key = (req.query.key as string) || 'compliance_score';
      const metric = await metricService.latestMetric(key);
      res.status(200).json({ success: true, data: metric });
    } catch (err) {
      next(err);
    }
  }
}

export const governanceController = new GovernanceController();
