import type { User, RefreshToken } from '@repo/database';

export interface AuthenticatedUser extends Partial<User> {
  id?: string;
  email?: string;
  tenantId?: string;
  orgId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      refreshTokenRecord?: RefreshToken;
    }
  }
}

export {};
