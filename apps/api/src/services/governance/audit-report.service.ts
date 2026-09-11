import { governanceRepository, type CreateAuditInput } from '@repo/database';

export type ComplianceFramework = 'SOC2' | 'GDPR' | 'HIPAA' | 'NIST_AI_RMF' | 'ISO27001';

export interface AuditReportData {
  framework: ComplianceFramework;
  generatedAt: string;
  overallScore: number;
  policySummary: {
    total: number;
    enabled: number;
    disabled: number;
  };
  violationSummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  };
  reviewQueue: {
    pendingFlagged: number;
  };
  findings: string[];
}

export class AuditReportService {
  async generateFrameworkReport(framework: ComplianceFramework): Promise<AuditReportData> {
    const [policies, violations, pendingReviews] = await Promise.all([
      governanceRepository.listPolicies(),
      governanceRepository.listViolations(),
      governanceRepository.pendingReviews(),
    ]);

    const enabledPolicies = policies.filter((p) => p.isEnabled);
    const findings: string[] = [];

    if (policies.length === 0) {
      findings.push('CRITICAL: No active governance policies defined in system.');
    } else if (enabledPolicies.length < policies.length) {
      findings.push(
        `WARN: ${policies.length - enabledPolicies.length} policy rules are currently disabled.`
      );
    }

    const criticalViolations = violations.filter((v) => v.severity === 'CRITICAL');
    const highViolations = violations.filter((v) => v.severity === 'HIGH');
    const mediumViolations = violations.filter((v) => v.severity === 'MEDIUM');
    const lowViolations = violations.filter((v) => v.severity === 'LOW');

    if (criticalViolations.length > 0) {
      findings.push(
        `CRITICAL: Found ${criticalViolations.length} unresolved critical compliance violations.`
      );
    }
    if (highViolations.length > 0) {
      findings.push(
        `HIGH: ${highViolations.length} high-severity violations require immediate mitigation.`
      );
    }

    if (pendingReviews.length > 10) {
      findings.push(
        `WARN: Review backlog elevated (${pendingReviews.length} prompts awaiting human sign-off).`
      );
    }

    let score = 100;
    score -= criticalViolations.length * 15;
    score -= highViolations.length * 8;
    score -= mediumViolations.length * 3;
    score -= lowViolations.length * 1;
    if (enabledPolicies.length === 0) score -= 30;
    const finalScore = Math.max(0, Math.min(100, score));

    const report: AuditReportData = {
      framework,
      generatedAt: new Date().toISOString(),
      overallScore: finalScore,
      policySummary: {
        total: policies.length,
        enabled: enabledPolicies.length,
        disabled: policies.length - enabledPolicies.length,
      },
      violationSummary: {
        critical: criticalViolations.length,
        high: highViolations.length,
        medium: mediumViolations.length,
        low: lowViolations.length,
        total: violations.length,
      },
      reviewQueue: {
        pendingFlagged: pendingReviews.length,
      },
      findings:
        findings.length > 0
          ? findings
          : ['All governance controls compliant with zero active violations.'],
    };

    const auditRecord: CreateAuditInput = {
      framework,
      score: finalScore,
      findings: JSON.stringify(report),
    };
    await governanceRepository.createAudit(auditRecord);

    return report;
  }

  exportToFormat(
    report: AuditReportData,
    format: 'json' | 'csv' | 'markdown'
  ): { content: string; contentType: string } {
    if (format === 'csv') {
      const rows = [
        ['Framework', report.framework],
        ['GeneratedAt', report.generatedAt],
        ['Score', report.overallScore.toString()],
        ['Total Policies', report.policySummary.total.toString()],
        ['Active Policies', report.policySummary.enabled.toString()],
        ['Critical Violations', report.violationSummary.critical.toString()],
        ['High Violations', report.violationSummary.high.toString()],
        ['Pending Reviews', report.reviewQueue.pendingFlagged.toString()],
        ['Findings', `"${report.findings.join('; ')}"`],
      ];
      return {
        content: rows.map((r) => r.join(',')).join('\n'),
        contentType: 'text/csv',
      };
    }

    if (format === 'markdown') {
      const md = [
        `# Compliance Audit Report: ${report.framework}`,
        `**Generated At:** ${report.generatedAt}  `,
        `**Overall Compliance Score:** ${report.overallScore} / 100`,
        '',
        '## Executive Summary',
        `- Active Policies: ${report.policySummary.enabled} of ${report.policySummary.total}`,
        `- Total Violations: ${report.violationSummary.total} (${report.violationSummary.critical} Critical, ${report.violationSummary.high} High)`,
        `- Unresolved Prompt Reviews: ${report.reviewQueue.pendingFlagged}`,
        '',
        '## Key Findings',
        ...report.findings.map((f) => `- ${f}`),
      ].join('\n');

      return {
        content: md,
        contentType: 'text/markdown',
      };
    }

    return {
      content: JSON.stringify(report, null, 2),
      contentType: 'application/json',
    };
  }
}

export const auditReportService = new AuditReportService();
