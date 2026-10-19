import {
  governanceRepository,
  type CreateAuditInput,
  type CreateAuditEventInput,
  type ListAuditEventsQuery,
} from '@repo/database';

export class AuditService {
  async createAudit(data: CreateAuditInput) {
    return governanceRepository.createAudit(data);
  }

  async listAudits() {
    return governanceRepository.listAudits();
  }

  async getAudit(id: string) {
    return governanceRepository.getAudit(id);
  }

  async latestAudit(framework: string) {
    return governanceRepository.getLatestAudit(framework);
  }

  // Audit Events
  async listAuditEvents(query?: ListAuditEventsQuery) {
    return governanceRepository.listAuditEvents(query);
  }

  async getAuditEvent(id: string) {
    return governanceRepository.getAuditEvent(id);
  }

  async recordAuditEvent(data: CreateAuditEventInput) {
    return governanceRepository.createAuditEvent(data);
  }
}

export const auditService = new AuditService();
