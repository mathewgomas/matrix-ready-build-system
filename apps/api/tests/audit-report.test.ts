import { describe, it, expect } from 'vitest';
import { auditReportService } from '../src/services/governance/audit-report.service.js';

describe('AuditReportService', () => {
  it('formats markdown export correctly', () => {
    const mockReport = {
      framework: 'SOC2' as const,
      generatedAt: '2026-09-10T00:00:00.000Z',
      overallScore: 92,
      policySummary: { total: 4, enabled: 4, disabled: 0 },
      violationSummary: { critical: 0, high: 1, medium: 0, low: 0, total: 1 },
      reviewQueue: { pendingFlagged: 1 },
      findings: ['HIGH: 1 high-severity violation.'],
    };

    const result = auditReportService.exportToFormat(mockReport, 'markdown');
    expect(result.contentType).toBe('text/markdown');
    expect(result.content).toContain('# Compliance Audit Report: SOC2');
    expect(result.content).toContain('92 / 100');
  });

  it('formats CSV export correctly', () => {
    const mockReport = {
      framework: 'GDPR' as const,
      generatedAt: '2026-09-10T00:00:00.000Z',
      overallScore: 100,
      policySummary: { total: 3, enabled: 3, disabled: 0 },
      violationSummary: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
      reviewQueue: { pendingFlagged: 0 },
      findings: ['Clean'],
    };

    const result = auditReportService.exportToFormat(mockReport, 'csv');
    expect(result.contentType).toBe('text/csv');
    expect(result.content).toContain('Framework,GDPR');
    expect(result.content).toContain('Score,100');
  });
});
