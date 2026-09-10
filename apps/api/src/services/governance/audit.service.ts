import { governanceRepository, type CreateAuditInput } from '@repo/database';

export class AuditService {
  async createAudit(data: CreateAuditInput) {
    return governanceRepository.createAudit(data);
  }

  async listAudits() {
    return governanceRepository.listAudits();
  }

  async latestAudit(framework: string) {
    return governanceRepository.getLatestAudit(framework);
  }
}

export const auditService = new AuditService();
