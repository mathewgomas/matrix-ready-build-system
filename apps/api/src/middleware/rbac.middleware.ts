import { Request, Response, NextFunction } from 'express';
import { AppPermission } from '@repo/schemas';
import { RBACService } from '../services/rbac.service.js';

interface RequestWithUser extends Request {
  user?: {
    id?: string;
    email?: string;
    role?: string;
  };
}

export function requirePermission(permission: AppPermission) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = (req as RequestWithUser).user;
    if (!user || !user.id) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const allowed = await RBACService.hasPermission(user.id, permission);

      if (!allowed) {
        res.status(403).json({
          error: 'Forbidden: Insufficient permissions',
          required: permission,
        });
        return;
      }

      next();
    } catch {
      res.status(500).json({ error: 'Internal authorization error' });
    }
  };
}
