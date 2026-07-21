import { apiGet, apiPost } from './client';

/** Composite trust score (0–100) with a label ("Excellent"…) and trend ("rising"…). */
export interface TrustScore {
  subjectId: string;
  subjectType: string;
  finalScore: number;
  trend: string;
  label: string;
  verificationComponent: number;
  historyComponent: number;
}

export function getPropertyTrustScore(propertyId: string): Promise<TrustScore> {
  return apiGet<TrustScore>(`/api/trustscore/property/${propertyId}`);
}

export function getUserTrustScore(userId: string): Promise<TrustScore> {
  return apiGet<TrustScore>(`/api/trustscore/user/${userId}`);
}

/**
 * Post-stay ratings that feed the property's trust score. Distinct from a public
 * review: these are the structured 1–5 dimensions, not free-text shown to others.
 */
export interface StayFeedbackInput {
  bookingId: string;
  accuracyRating: number;
  cleanlinessRating: number;
  safetyRating: number;
  comment?: string;
}

export function submitStayFeedback(input: StayFeedbackInput): Promise<unknown> {
  return apiPost('/api/trustscore/stay-feedback', input);
}
