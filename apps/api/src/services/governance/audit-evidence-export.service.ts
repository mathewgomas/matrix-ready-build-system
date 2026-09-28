import crypto from 'crypto';
import { createRequire } from 'module';
import { Response } from 'express';
import { prisma } from '@repo/database';

const require = createRequire(import.meta.url);
const archiver = require('archiver');

export interface ManifestData {
  generatedAt: string;
  generatedBy: string;
  organizationId: string;
  exportVersion: string;
  hashAlgorithm: string;
  recordCounts: {
    policies: number;
    revisions: number;
    approvals: number;
    violations: number;
    auditEvents: number;
  };
}

export class AuditEvidenceExportService {
  static async streamEvidenceZip(
    res: Response,
    actorEmail = 'system:auditor',
    orgId = 'default'
  ): Promise<void> {
    // 1. Gather all governance datasets in parallel
    const [policies, revisions, approvals, violations, auditEvents] = await Promise.all([
      prisma.governancePolicy.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.policyRevision.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.policyApproval.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.complianceViolation.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.auditEvent.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);

    // 2. Format JSON payloads
    const filesToArchive: Record<string, string> = {
      'policies.json': JSON.stringify(policies, null, 2),
      'revisions.json': JSON.stringify(revisions, null, 2),
      'approvals.json': JSON.stringify(approvals, null, 2),
      'violations.json': JSON.stringify(violations, null, 2),
      'audit-events.json': JSON.stringify(auditEvents, null, 2),
    };

    // 3. Compute individual SHA-256 checksums
    const checksumLines: string[] = [];
    for (const [filename, content] of Object.entries(filesToArchive)) {
      const hash = crypto.createHash('sha256').update(content).digest('hex');
      checksumLines.push(`${hash}  ${filename}`);
    }

    const manifest: ManifestData = {
      generatedAt: new Date().toISOString(),
      generatedBy: actorEmail,
      organizationId: orgId,
      exportVersion: '1.0.0',
      hashAlgorithm: 'SHA-256',
      recordCounts: {
        policies: policies.length,
        revisions: revisions.length,
        approvals: approvals.length,
        violations: violations.length,
        auditEvents: auditEvents.length,
      },
    };

    const manifestContent = JSON.stringify(manifest, null, 2);
    const manifestHash = crypto.createHash('sha256').update(manifestContent).digest('hex');
    checksumLines.push(`${manifestHash}  manifest.json`);

    const checksumContent = checksumLines.join('\n') + '\n';

    // 4. Configure streaming HTTP response headers
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `governance-evidence-${timestamp}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // 5. Initialize and pipe archive
    await new Promise<void>((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 9 } });

      archive.on('error', (err: Error) => {
        if (!res.headersSent) {
          res.status(500).json({ error: err.message });
        } else {
          res.destroy(err);
        }

        reject(err);
      });

      res.on('finish', resolve);
      res.on('close', resolve);

      archive.pipe(res);

      for (const [name, content] of Object.entries(filesToArchive)) {
        archive.append(content, { name });
      }

      archive.append(manifestContent, { name: 'manifest.json' });
      archive.append(checksumContent, { name: 'checksums.sha256' });

      archive.finalize().catch(reject);
    });

    // 6. Record non-repudiation audit event
    await prisma.auditEvent.create({
      data: {
        action: 'EVIDENCE_PACKAGE_EXPORTED',
        actorEmail,
        resource: 'governance:evidence-export',
        ipAddress: '127.0.0.1',
        orgId,
        metadata: JSON.stringify({
          filename,
          recordCounts: manifest.recordCounts,
          sha256Manifest: manifestHash,
        }),
      },
    });
  }
}
