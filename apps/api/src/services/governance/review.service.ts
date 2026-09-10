import { governanceRepository, type CreatePromptReviewInput } from '@repo/database';

export class ReviewService {
  async createReview(data: CreatePromptReviewInput) {
    if (data.riskScore > 90) {
      data.status = 'FLAGGED';
    }

    return governanceRepository.createReview(data);
  }

  async listReviews() {
    return governanceRepository.listReviews();
  }

  async getReview(id: string) {
    return governanceRepository.getReview(id);
  }

  async approveReview(id: string, reviewerEmail: string) {
    return governanceRepository.approveReview(id, reviewerEmail);
  }

  async rejectReview(id: string, reviewerEmail: string) {
    return governanceRepository.rejectReview(id, reviewerEmail);
  }

  async pendingReviews() {
    return governanceRepository.pendingReviews();
  }

  async reviewCounts() {
    return governanceRepository.reviewCounts();
  }
}

export const reviewService = new ReviewService();
