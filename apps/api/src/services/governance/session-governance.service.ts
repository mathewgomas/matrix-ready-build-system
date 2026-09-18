import { prisma } from '@repo/database';

export interface SessionResponse {
  id: string;
  userId: string;
  userEmail: string;
  familyId: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isRevoked: boolean;
}

export class SessionGovernanceService {
  private static async resolveOrgId(): Promise<string | null> {
    try {
      const org =
        (await prisma.organization.findUnique({
          where: { slug: 'acme-corp' },
        })) || (await prisma.organization.findFirst());

      return org?.id ?? null;
    } catch {
      return null;
    }
  }

  static async listSessions(onlyActive = false): Promise<SessionResponse[]> {
    const whereClause = onlyActive ? { revokedAt: null, expiresAt: { gt: new Date() } } : {};

    const sessions = await prisma.refreshToken.findMany({
      where: whereClause,
      include: {
        user: {
          select: { email: true },
        },
      },
      orderBy: { lastActiveAt: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      userEmail: s.user.email,
      familyId: s.familyId,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastActiveAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      isRevoked: s.revokedAt !== null,
    }));
  }

  static async listSessionsByUser(userId: string): Promise<SessionResponse[]> {
    const sessions = await prisma.refreshToken.findMany({
      where: { userId },
      include: {
        user: { select: { email: true } },
      },
      orderBy: { lastActiveAt: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      userEmail: s.user.email,
      familyId: s.familyId,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt.toISOString(),
      lastUsedAt: s.lastActiveAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      isRevoked: s.revokedAt !== null,
    }));
  }

  static async revokeSession(
    sessionId: string,
    actorEmail: string,
    ipAddress?: string
  ): Promise<{ success: boolean; sessionId: string }> {
    const session = await prisma.refreshToken.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
      include: { user: { select: { email: true } } },
    });

    const orgId = await this.resolveOrgId();

    if (orgId) {
      await prisma.auditEvent.create({
        data: {
          orgId,
          actorEmail,
          action: 'SESSION_REVOKED',
          resource: `session:${sessionId}`,
          ipAddress: ipAddress ?? null,
          metadata: JSON.stringify({
            targetUserId: session.userId,
            targetUserEmail: session.user.email,
            familyId: session.familyId,
          }),
        },
      });
    }

    return { success: true, sessionId: session.id };
  }

  static async revokeAllUserSessions(
    userId: string,
    actorEmail: string,
    ipAddress?: string
  ): Promise<{ success: boolean; revokedCount: number }> {
    const { count } = await prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    const orgId = await this.resolveOrgId();

    if (orgId) {
      await prisma.auditEvent.create({
        data: {
          orgId,
          actorEmail,
          action: 'SESSION_REVOKED_ALL',
          resource: `user:${userId}`,
          ipAddress: ipAddress ?? null,
          metadata: JSON.stringify({
            targetUserId: userId,
            revokedCount: count,
          }),
        },
      });
    }

    return { success: true, revokedCount: count };
  }
}
