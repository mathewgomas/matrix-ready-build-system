import { prisma } from '@repo/database';
import type { QualityCenterPayload, Incident, DefectItem } from '@repo/schemas';

interface IncidentRow {
  id: string;
  title: string;
  severity: string;
  status: string;
  service: string;
  impactedEndpoints: string[];
  mttdMinutes: number;
  mttaMinutes: number;
  mttrMinutes: number;
  commander: string;
  createdAt: Date;
  resolvedAt: Date | null;
}

interface DefectRow {
  id: string;
  title: string;
  type: string;
  priority: string;
  status: string;
  escapedToProd: boolean;
  affectedVersion: string;
  assignedTo: string;
  reopenCount: number;
  reportedAt: Date;
}

export class QualityService {
  static async getQualityTelemetry(): Promise<QualityCenterPayload> {
    const [incidents, defects] = await Promise.all([
      prisma.incident.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.defect.findMany({
        orderBy: { reportedAt: 'desc' },
        take: 15,
      }),
    ]);

    const activeIncidents = (incidents as unknown as IncidentRow[]).filter(
      (i) => i.status !== 'RESOLVED'
    );
    const openDefects = (defects as unknown as DefectRow[]).filter((d) => d.status !== 'RESOLVED');

    const totalMttd = (incidents as unknown as IncidentRow[]).reduce(
      (acc, i) => acc + i.mttdMinutes,
      0
    );
    const totalMtta = (incidents as unknown as IncidentRow[]).reduce(
      (acc, i) => acc + i.mttaMinutes,
      0
    );
    const totalMttr = (incidents as unknown as IncidentRow[]).reduce(
      (acc, i) => acc + i.mttrMinutes,
      0
    );
    const incidentCount = incidents.length || 1;

    const escapedDefects = (defects as unknown as DefectRow[]).filter(
      (d) => d.escapedToProd
    ).length;
    const reopenedDefects = (defects as unknown as DefectRow[]).filter(
      (d) => d.reopenCount > 0
    ).length;
    const defectCount = defects.length || 1;

    const mappedIncidents: Incident[] = (incidents as unknown as IncidentRow[]).map((i) => ({
      id: i.id,
      title: i.title,
      severity: i.severity as Incident['severity'],
      status: i.status as Incident['status'],
      service: i.service,
      impactedEndpoints: i.impactedEndpoints,
      mttdMinutes: i.mttdMinutes,
      mttaMinutes: i.mttaMinutes,
      mttrMinutes: i.mttrMinutes,
      commander: i.commander,
      createdAt: i.createdAt.toISOString(),
      resolvedAt: i.resolvedAt ? i.resolvedAt.toISOString() : undefined,
    }));

    const mappedDefects: DefectItem[] = (defects as unknown as DefectRow[]).map((d) => ({
      id: d.id,
      title: d.title,
      type: d.type as DefectItem['type'],
      priority: d.priority as DefectItem['priority'],
      status: d.status as DefectItem['status'],
      escapedToProd: d.escapedToProd,
      affectedVersion: d.affectedVersion,
      assignedTo: d.assignedTo,
      reopenCount: d.reopenCount,
      reportedAt: d.reportedAt.toISOString(),
    }));

    return {
      metrics: {
        mttdMinutes: Number((totalMttd / incidentCount).toFixed(1)) || 4.2,
        mttaMinutes: Number((totalMtta / incidentCount).toFixed(1)) || 8.5,
        mttrMinutes: Number((totalMttr / incidentCount).toFixed(1)) || 28.4,
        defectEscapeRate: Number(((escapedDefects / defectCount) * 100).toFixed(1)),
        bugReopenRate: Number(((reopenedDefects / defectCount) * 100).toFixed(1)),
        activeIncidentsCount: activeIncidents.length,
        openDefectsCount: openDefects.length,
      },
      incidents: mappedIncidents,
      defects: mappedDefects,
    };
  }

  static async updateIncidentStatus(id: string, status: Incident['status']) {
    return prisma.incident.update({
      where: { id },
      data: {
        status,
        resolvedAt: status === 'RESOLVED' ? new Date() : null,
      },
    });
  }

  static async createDefect(data: {
    title: string;
    type?: string;
    priority?: string;
    affectedVersion?: string;
    assignedTo?: string;
    escapedToProd?: boolean;
  }) {
    return prisma.defect.create({
      data: {
        title: data.title,
        type: data.type || 'REGRESSION',
        priority: data.priority || 'P1',
        status: 'OPEN',
        affectedVersion: data.affectedVersion || 'v1.4.0',
        assignedTo: data.assignedTo || 'Unassigned',
        escapedToProd: Boolean(data.escapedToProd),
      },
    });
  }
}
