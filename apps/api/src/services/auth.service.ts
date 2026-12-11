import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '@repo/database';

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
  familyId?: string;
  parentTokenId?: string;
}

export class AuthService {
  private static async resolveOrgId(): Promise<string | null> {
    try {
      const org =
        (await prisma.organization.findUnique({ where: { slug: 'acme-corp' } })) ||
        (await prisma.organization.findFirst());
      return org?.id ?? null;
    } catch {
      return null;
    }
  }

  private static async recordAuditEventSafe(params: {
    actorEmail: string;
    action: string;
    resource: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string | null;
  }) {
    try {
      const orgId = await this.resolveOrgId();
      if (!orgId) return;

      await prisma.auditEvent.create({
        data: {
          orgId,
          actorEmail: params.actorEmail,
          action: params.action,
          resource: params.resource,
          metadata: params.metadata ? JSON.stringify(params.metadata) : null,
          ipAddress: params.ipAddress ?? null,
        },
      });
    } catch (err) {
      console.error(`[AUDIT ERROR] Failed to record audit event ${params.action}:`, err);
    }
  }

  static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private static readonly ROLE_RANK = ['ADMIN', 'PRO', 'FREE'];

  static async resolveRole(userId: string): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        plan: true,
        roles: {
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return 'FREE';
    }

    const candidates = [
      ...user.roles.map((ur) => ur.role.name.toUpperCase()),
      String(user.plan ?? 'FREE').toUpperCase(),
    ];

    return this.ROLE_RANK.find((r) => candidates.includes(r)) ?? 'FREE';
  }
  static generateAccessToken(user: { id: string; email: string; role?: string | null }) {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      throw new Error('JWT_SECRET must be configured and at least 32 bytes long');
    }

    return jwt.sign(
      {
        id: user.id,
        userId: user.id,
        email: user.email,
        role: user.role || 'FREE',
      },
      secret,
      {
        algorithm: 'HS256',
        expiresIn: '15m',
      }
    );
  }

  static async revokeRefreshToken(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);

    return prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  static async issueRefreshToken(userId: string, meta: SessionMeta = {}): Promise<string> {
    const rawToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const familyId = meta.familyId ?? crypto.randomUUID();

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId,
        familyId,
        parentTokenId: meta.parentTokenId ?? null,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return rawToken;
  }

  static async rotateRefreshToken(
    rawToken: string,
    meta: { userAgent?: string; ipAddress?: string } = {}
  ) {
    const tokenHash = this.hashToken(rawToken);
    const record = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    // Reuse detection: If token was previously revoked, flag alert and revoke entire family
    if (record?.revokedAt) {
      console.warn(
        `[SECURITY ALERT] Replay detected for family ${record.familyId}. Revoking entire family.`
      );

      await this.recordAuditEventSafe({
        actorEmail: record.user?.email || 'security-alert@system.local',
        action: 'TOKEN_REUSE_DETECTED',
        resource: `auth/sessions/${record.familyId}`,
        metadata: {
          familyId: record.familyId,
          tokenId: record.id,
          replayedAt: new Date().toISOString(),
          userAgent: meta.userAgent || record.userAgent,
          ipAddress: meta.ipAddress || record.ipAddress,
        },
        ipAddress: meta.ipAddress || record.ipAddress,
      });

      await prisma.refreshToken.updateMany({
        where: { familyId: record.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return null;
    }

    if (!record || record.expiresAt < new Date()) {
      return null;
    }

    // Revoke old token
    await prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    // Advance token lineage within the same family
    const role = await this.resolveRole(record.userId);

    const newAccessToken = this.generateAccessToken({
      ...record.user,
      role,
    });
    const newRefreshToken = await this.issueRefreshToken(record.userId, {
      familyId: record.familyId,
      parentTokenId: record.id,
      userAgent: meta.userAgent ?? record.userAgent ?? undefined,
      ipAddress: meta.ipAddress ?? record.ipAddress ?? undefined,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: record.user.id,
        email: record.user.email,
        name: record.user.name,
        role,
      },
    };
  }

  static async listSessions(userId: string, currentFamilyId?: string) {
    const activeSessions = await prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastActiveAt: 'desc' },
      distinct: ['familyId'],
      select: {
        id: true,
        familyId: true,
        userAgent: true,
        ipAddress: true,
        lastActiveAt: true,
        createdAt: true,
      },
    });

    return activeSessions.map((session) => ({
      ...session,
      isCurrent: session.familyId === currentFamilyId,
    }));
  }

  static async revokeSession(userId: string, familyId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    const result = await prisma.refreshToken.updateMany({
      where: { userId, familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (user?.email) {
      await this.recordAuditEventSafe({
        actorEmail: user.email,
        action: 'SESSION_REVOKED',
        resource: `auth/sessions/${familyId}`,
        metadata: { familyId, count: result.count },
      });
    }

    return result;
  }

  static async revokeAllOtherSessions(userId: string, currentFamilyId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    const result = await prisma.refreshToken.updateMany({
      where: { userId, familyId: { not: currentFamilyId }, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (user?.email) {
      await this.recordAuditEventSafe({
        actorEmail: user.email,
        action: 'SESSION_REVOKED_ALL',
        resource: `auth/sessions`,
        metadata: { currentFamilyId, count: result.count },
      });
    }

    return result;
  }
}
