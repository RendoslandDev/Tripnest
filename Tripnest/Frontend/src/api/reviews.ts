import { apiDelete, apiGet, apiGetList, apiPost } from './client';

export const REVIEW_TYPE = { propertyReview: 0, tenantReview: 1 } as const;

export interface ReviewDto {
  reviewId: string;
  reviewerId: string;
  revieweeId: string;
  propertyId: string;
  rating: number;
  comment: string;
  type: number; // see REVIEW_TYPE
  createdAt: string;
}

/**
 * Leave a review on a completed stay. The backend enforces the honest-review rules
 * (must be the stay's tenant, stay completed, one review per booking).
 */
export function submitReview(input: {
  bookingId: string;
  propertyId: string;
  rating: number; // 1–5
  comment?: string;
}): Promise<unknown> {
  return apiPost('/api/reviews', input);
}

/** Reviews the caller has written. */
export function getMyReviews(): Promise<ReviewDto[]> {
  return apiGetList<ReviewDto>('/api/reviews/mine');
}

export function getReview(reviewId: string): Promise<ReviewDto> {
  return apiGet<ReviewDto>(`/api/reviews/${reviewId}`);
}

/** Author-only; the backend rejects deleting someone else's review. */
export function deleteReview(reviewId: string): Promise<unknown> {
  return apiDelete(`/api/reviews/${reviewId}`);
}

/** AI digest of a listing's reviews — themes rather than a wall of text. */
export interface ReviewSummaryDto {
  summary: string;
  positives: string[];
  negatives: string[];
  reviewCount: number;
}

export function getPropertyReviewSummary(propertyId: string): Promise<ReviewSummaryDto> {
  return apiGet<ReviewSummaryDto>(`/api/reviews/property/${propertyId}/summary`);
}
