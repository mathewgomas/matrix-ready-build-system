import { Router, Request, Response, NextFunction } from 'express';
import { SessionGovernanceService } from '../../services/governance/session-governance.service.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    email?: string;
    role?: string;
  };
}

export const governanceRouter = Router();

governanceRouter.get('/sessions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const onlyActive = req.query.active === 'true';
    const sessions = await SessionGovernanceService.listSessions(onlyActive);
    res.json({ success: true, data: sessions });
  } catch (error) {
    next(error);
  }
});

governanceRouter.get(
  '/sessions/:userId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const sessions = await SessionGovernanceService.listSessionsByUser(userId);
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.post(
  '/sessions/:sessionId/revoke',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sessionId } = req.params;
      const actorEmail = req.user?.email || 'admin@system.local';
      const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;

      const result = await SessionGovernanceService.revokeSession(sessionId, actorEmail, ipAddress);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

governanceRouter.post(
  '/users/:userId/revoke-all',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.params;
      const actorEmail = req.user?.email || 'admin@system.local';
      const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;

      const result = await SessionGovernanceService.revokeAllUserSessions(
        userId,
        actorEmail,
        ipAddress
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);
