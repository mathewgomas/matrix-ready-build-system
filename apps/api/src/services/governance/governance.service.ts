import { governanceRepository } from '@repo/database';

export class GovernanceService {
  async listPolicies() {
    return governanceRepository.listPolicies();
  }

  async getPolicy(id: string) {
    return governanceRepository.getPolicy(id);
  }

  async createPolicy(data: unknown) {
    return governanceRepository.createPolicy(data);
  }

  async updatePolicy(id: string, data: unknown) {
    return governanceRepository.updatePolicy(id, data);
  }

  async deletePolicy(id: string) {
    return governanceRepository.deletePolicy(id);
  }
}

export const governanceService = new GovernanceService();
