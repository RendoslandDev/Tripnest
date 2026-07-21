import { apiGet, apiGetList, apiPost } from './client';

// Escrow-backed payments (Paystack). The server derives the amount from the
// booking; the browser only initiates and then reflects status — the Paystack
// webhook is the source of truth for funds moving into escrow.

export const ESCROW_STATUS = {
  pending: 0,
  heldInEscrow: 1,
  released: 2,
  refunded: 3,
  disputed: 4,
} as const;

export interface EscrowResponseDto {
  escrowId: string;
  bookingId: string;
  amount: number;
  status: number; // EscrowStatus, see ESCROW_STATUS
  createdAt: string;
  heldAt?: string | null;
  releasedAt?: string | null;
  releaseReason?: string | null;
  paymentReference?: string | null;
  checkoutUrl?: string | null; // set on initiate only
}

export function initiateEscrow(bookingId: string): Promise<EscrowResponseDto> {
  return apiPost<EscrowResponseDto>('/api/escrow/initiate', { bookingId });
}

export function getEscrow(escrowId: string): Promise<EscrowResponseDto> {
  return apiGet<EscrowResponseDto>(`/api/escrow/${escrowId}`);
}

/** The escrow attached to a booking — tenant or the property's landlord only. */
export function getEscrowByBooking(bookingId: string): Promise<EscrowResponseDto> {
  return apiGet<EscrowResponseDto>(`/api/escrow/booking/${bookingId}`);
}

/** Every escrow the caller paid for, newest first — the "held funds" view. */
export function getMyEscrows(): Promise<EscrowResponseDto[]> {
  return apiGetList<EscrowResponseDto>('/api/escrow/mine');
}

/**
 * Ask the server to re-check the payment with Paystack and hold the funds if it
 * succeeded. Idempotent — this is the fallback when the webhook is late or the
 * user closed the tab before returning from the hosted checkout.
 */
export function verifyEscrowPayment(bookingId: string): Promise<EscrowResponseDto> {
  return apiPost<EscrowResponseDto>(`/api/escrow/booking/${bookingId}/verify`);
}

/**
 * Release held funds to the landlord — the guest confirming the stay was fine,
 * ahead of the automatic post-checkout release.
 */
export function releaseEscrow(escrowId: string): Promise<unknown> {
  return apiPost(`/api/escrow/${escrowId}/release`);
}

/** Raise a dispute against held funds; an admin resolves it. Only valid while HeldInEscrow. */
export function disputeEscrow(escrowId: string, reason: string): Promise<unknown> {
  return apiPost(`/api/escrow/${escrowId}/dispute`, { reason });
}

/** True for the placeholder URL the backend returns when Paystack isn't configured (dev). */
export function isSimulatedCheckout(url: string | null | undefined): boolean {
  return !!url && url.includes('checkout.paystack.test');
}

// The checkout in flight, so the Paystack return page can pick polling back up
// after the full-page redirect away to the hosted checkout.

const PENDING_KEY = 'tripnest.pendingCheckout';

export interface PendingCheckout {
  escrowId: string;
  bookingId: string;
  propertyTitle: string;
}

export function savePendingCheckout(pending: PendingCheckout): void {
  try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending)); } catch { /* ignore */ }
}

export function readPendingCheckout(): PendingCheckout | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PendingCheckout) : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout(): void {
  try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
}
