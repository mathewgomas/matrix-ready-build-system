import { prisma } from '@repo/database';
import type {
  ReliabilityOverview,
  CreateIncidentInput,
  UpdateIncidentStatusInput,
  SloDefinition,
  IncidentItem,
  AlertRule,
} from '@repo/schemas';

interface RawSloRow {
  id: string;
  name: string;
  service: string;
  metricTarget: number;
  timeWindowDays: number;
  targetLatencyMs: number | null;
  currentSli: number;
  errorBudgetRemaining: number;
  burnRate: number;
  status: 'HEALTHY' | 'WARNING' | 'EXHAUSTED';
}

interface RawIncidentRow {
  id: string;
  incidentNumber: string;
  title: string;
  severity: 'SEV_1' | 'SEV_2' | 'SEV_3' | 'SEV_4';
  status: 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED';
  impactScope: string;
  commander: string;
  summary: string | null;
  rootCause: string | null;
  startedAt: Date;
  resolvedAt: Date | null;
  events: Array<{
    id: string;
    incidentId: string;
    message: string;
    type: 'STATUS_CHANGE' | 'ACTION_ITEM' | 'MITIGATION' | 'ROOT_CAUSE';
    author: string;
    timestamp: Date;
  }>;
}

export class ReliabilityService {
  static async getOverview(): Promise<ReliabilityOverview> {
    const slos = (await prisma.serviceLevelObjective.findMany({
      orderBy: { name: 'asc' },
    })) as unknown as RawSloRow[];

    const incidents = (await prisma.incident.findMany({
      include: { events: { orderBy: { timestamp: 'desc' } } },
      orderBy: { startedAt: 'desc' },
      take: 20,
    })) as unknown as RawIncidentRow[];

    const alertRules = (await prisma.alertRule.findMany({
      orderBy: { name: 'asc' },
    })) as unknown as AlertRule[];

    const mappedSlos: SloDefinition[] = slos.map((s) => ({
      id: s.id,
      name: s.name,
      service: s.service,
      metricTarget: s.metricTarget,
      timeWindowDays: s.timeWindowDays,
      targetLatencyMs: s.targetLatencyMs,
      currentSli: s.currentSli,
      errorBudgetRemaining: s.errorBudgetRemaining,
      burnRate: s.burnRate,
      status: s.status,
    }));

    const mappedIncidents: IncidentItem[] = incidents.map((i) => ({
      id: i.id,
      incidentNumber: i.incidentNumber,
      title: i.title,
      severity: i.severity,
      status: i.status,
      impactScope: i.impactScope,
      commander: i.commander,
      summary: i.summary,
      rootCause: i.rootCause,
      startedAt: i.startedAt.toISOString(),
      resolvedAt: i.resolvedAt ? i.resolvedAt.toISOString() : null,
      events: i.events.map((e) => ({
        id: e.id,
        incidentId: e.incidentId,
        message: e.message,
        type: e.type,
        author: e.author,
        timestamp: e.timestamp.toISOString(),
      })),
    }));

    const activeIncidents = mappedIncidents.filter((i) => i.status !== 'RESOLVED');
    const recentResolvedIncidents = mappedIncidents.filter((i) => i.status === 'RESOLVED');

    return {
      overallAvailability: 99.94,
      mttrMinutes: 18.5,
      activeIncidentsCount: activeIncidents.length,
      slos: mappedSlos,
      activeIncidents,
      recentResolvedIncidents,
      alertRules,
    };
  }

  static async createIncident(input: CreateIncidentInput) {
    const count = await prisma.incident.count();
    const incidentNumber = `INC-${1000 + count + 1}`;

    return prisma.incident.create({
      data: {
        incidentNumber,
        title: input.title,
        severity: input.severity,
        impactScope: input.impactScope,
        commander: input.commander,
        summary: input.summary ?? 'Incident declared via Reliability Command Center',
        events: {
          create: {
            message: `Incident declared as ${input.severity} with scope: ${input.impactScope}`,
            author: input.commander,
            type: 'STATUS_CHANGE',
          },
        },
      },
      include: { events: true },
    });
  }

  static async updateIncidentStatus(id: string, input: UpdateIncidentStatusInput) {
    const isResolved = input.status === 'RESOLVED';

    return prisma.incident.update({
      where: { id },
      data: {
        status: input.status,
        rootCause: input.rootCause ?? undefined,
        resolvedAt: isResolved ? new Date() : undefined,
        events: {
          create: {
            message: input.message,
            author: 'Incident Commander',
            type: isResolved ? 'MITIGATION' : 'STATUS_CHANGE',
          },
        },
      },
      include: { events: true },
    });
  }
}
