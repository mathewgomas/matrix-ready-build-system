/* eslint-disable @typescript-eslint/no-namespace */

import { Role } from '../auth/roles.js';

export interface AuthJwtPayload {
  id?: string;
  userId?: string;
  email?: string;
  role?: Role | string;
  tenantId?: string;
  orgId?: string;
  plan?: string;
  name?: string;
  [key: string]: unknown;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthJwtPayload;
      requestId?: string;
    }
  }
}

export {};
