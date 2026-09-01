import { prisma } from '@repo/database';
import type { BillingOverview, UpdateSpendingLimitInput } from '@repo/schemas';

interface RawProjectRow {
  id: string;
  name: string;
  slug: string;
  tokensUsed: number;
  tokenBudget: number;
  usageRecords: Array<{
    tokensIn: number;
    tokensOut: number;
    costUsd: number;
    reqCount: number;
    date: Date;
  }>;
}

interface RawInvoiceRow {
  id: string;
  invoiceNumber: string;
  amountUsd: number;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
  periodStart: Date;
  periodEnd: Date;
  paidAt: Date | null;
}

export class BillingService {
  static async getBillingOverview(): Promise<BillingOverview> {
    let org = await prisma.organization.findFirst({
      include: {
        projects: {
          include: {
            usageRecords: {
              orderBy: { date: 'asc' },
            },
          },
        },
        invoices: {
          orderBy: { periodStart: 'desc' },
          take: 6,
        },
      },
    });

    if (!org) {
      // Create default demo org if none exists
      org = await prisma.organization.create({
        data: {
          name: 'Acme Quality Corp',
          slug: 'acme-corp',
          plan: 'PRO',
          spendingLimitUsd: 250.0,
          currentSpendUsd: 84.62,
          projects: {
            create: {
              name: 'Core Production AI',
              slug: 'core-prod-ai',
              tokenBudget: 15000000,
              tokensUsed: 4250000,
            },
          },
        },
        include: {
          projects: {
            include: { usageRecords: true },
          },
          invoices: true,
        },
      });
    }

    const typedProjects = org.projects as unknown as RawProjectRow[];
    const typedInvoices = org.invoices as unknown as RawInvoiceRow[];

    const totalTokensUsed = typedProjects.reduce((sum, p) => sum + p.tokensUsed, 0);
    const totalTokenBudget = typedProjects.reduce((sum, p) => sum + p.tokenBudget, 0) || 1;

    // Aggregate daily usage across all projects
    const dailyMap = new Map<string, { tokens: number; costUsd: number; requests: number }>();
    typedProjects.forEach((proj) => {
      proj.usageRecords.forEach((u) => {
        const dateStr = u.date.toISOString().split('T')[0] ?? '';
        const prev = dailyMap.get(dateStr) || { tokens: 0, costUsd: 0, requests: 0 };
        dailyMap.set(dateStr, {
          tokens: prev.tokens + u.tokensIn + u.tokensOut,
          costUsd: Number((prev.costUsd + u.costUsd).toFixed(4)),
          requests: prev.requests + u.reqCount,
        });
      });
    });

    const dailyUsage = Array.from(dailyMap.entries()).map(([date, stats]) => ({
      date,
      ...stats,
    }));

    const projectBreakdown = typedProjects.map((p) => {
      const projCost = p.usageRecords.reduce((sum, u) => sum + u.costUsd, 0);
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        tokensUsed: p.tokensUsed,
        costUsd: Number(projCost.toFixed(3)),
        tokenBudget: p.tokenBudget,
      };
    });

    const mappedInvoices = typedInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      amountUsd: inv.amountUsd,
      status: inv.status,
      period: `${inv.periodStart.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`,
      paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    }));

    const spendingProgressPct = Number(
      Math.min(100, (org.currentSpendUsd / (org.spendingLimitUsd || 1)) * 100).toFixed(1)
    );
    const budgetProgressPct = Number(
      Math.min(100, (totalTokensUsed / totalTokenBudget) * 100).toFixed(1)
    );

    return {
      plan: (org.plan as 'FREE' | 'PRO' | 'ENTERPRISE') || 'PRO',
      spendingLimitUsd: org.spendingLimitUsd,
      currentSpendUsd: org.currentSpendUsd,
      spendingProgressPct,
      totalTokensUsed,
      tokenBudget: totalTokenBudget,
      budgetProgressPct,
      dailyUsage,
      projects: projectBreakdown,
      invoices: mappedInvoices,
    };
  }

  static async updateSpendingLimit(input: UpdateSpendingLimitInput) {
    const org = await prisma.organization.findFirst();
    if (!org) {
      throw new Error('Organization not found');
    }
    return prisma.organization.update({
      where: { id: org.id },
      data: { spendingLimitUsd: input.spendingLimitUsd },
    });
  }
}
