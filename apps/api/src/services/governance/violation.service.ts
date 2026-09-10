import { governanceRepository, type CreateViolationInput } from '@repo/database';

export class ViolationService {
  async createViolation(data: CreateViolationInput) {
    return governanceRepository.createViolation(data);
  }

  async listViolations() {
    return governanceRepository.listViolations();
  }

  async getViolation(id: string) {
    return governanceRepository.getViolation(id);
  }

  async violationsByPolicy(policyId: string) {
    return governanceRepository.violationsByPolicy(policyId);
  }

  async violationsBySeverity(severity: string) {
    return governanceRepository.violationsBySeverity(severity);
  }

  async violationsByActor(actorEmail: string) {
    return governanceRepository.violationsByActor(actorEmail);
  }

  async violationCounts() {
    return governanceRepository.violationCounts();
  }
}

export const violationService = new ViolationService();
