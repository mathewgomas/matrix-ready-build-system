import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '@repo/database';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-12345';
const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_DAYS = 7;

export class AuthService {
  static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  static generateAccessToken(user: { id: string; email: string; role?: string }): string {
    return jwt.sign({ sub: user.id, email: user.email, role: user.role || 'user' }, JWT_SECRET, {
      expiresIn: ACCESS_TOKEN_TTL,
    });
  }

  static async issueRefreshToken(userId: string): Promise<string> {
    const rawToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt,
      },
    });

    return rawToken;
  }

  static async rotateRefreshToken(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);

    const record = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    // Reuse detection: If token was previously revoked, invalidate all tokens for that user
    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      if (record?.revokedAt) {
        // Suspected token theft: invalidate all active refresh tokens for this user
        await prisma.refreshToken.updateMany({
          where: { userId: record.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        console.warn(
          `[SECURITY ALERT] Replay detected for user ${record.userId}. Revoked all tokens.`
        );
      }
      return null;
    }

    // Revoke old token
    await prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    // Issue new access + refresh token
    const newAccessToken = this.generateAccessToken(record.user);
    const newRefreshToken = await this.issueRefreshToken(record.userId);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: record.user.id,
        email: record.user.email,
        name: record.user.name,
      },
    };
  }

  static async revokeRefreshToken(rawToken: string): Promise<boolean> {
    const tokenHash = this.hashToken(rawToken);
    const record = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!record) return false;

    await prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });
    return true;
  }
}
