import { apiDelete, apiGet, apiGetList, apiPatch, apiPost } from './client';
import type { EscrowResponseDto } from './escrow';

// Admin workspace: dispute queue, assistant-escalation support tickets and
// the audit trail. All Admin-role-only server-side.

export function getDisputedEscrows(): Promise<EscrowResponseDto[]> {
  return apiGetList<EscrowResponseDto>('/api/escrow/disputes');
}

/** approved=true releases the funds to the landlord; false refunds the tenant. */
export function resolveDispute(escrowId: string, approved: boolean): Promise<unknown> {
  return apiPatch(`/api/escrow/${escrowId}/resolve-dispute`, { approved });
}

export function refundEscrow(escrowId: string, reason: string): Promise<unknown> {
  return apiPost(`/api/escrow/${escrowId}/refund`, { reason });
}

/** AI-drafted, neutral summary of a dispute — reading aid only, the admin still decides. */
export interface DisputeBriefDto {
  brief: string;
  keyPoints: string[];
  inconsistencies: string[];
  disclaimer: string;
}

export function getDisputeBrief(escrowId: string): Promise<DisputeBriefDto> {
  return apiGet<DisputeBriefDto>(`/api/escrow/${escrowId}/dispute-brief`);
}

export const TICKET_STATUS_LABELS = ['Open', 'Resolved'] as const;

export interface SupportTicketDto {
  ticketId: string;
  userId: string;
  userName?: string | null;
  userEmail?: string | null;
  /**
   * Admin-only. Phone numbers are hidden from every other role — contact runs through in-app
   * chat — but an admin working a ticket needs a way to reach someone who has gone quiet.
   */
  userPhone?: string | null;
  subject: string;
  summary: string;
  status: number; // index into TICKET_STATUS_LABELS
  conversationId?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  /**
   * Urgent tickets (lockout / unsafe guest) carry a 15-minute human-response promise and page
   * every admin through the emergency channel, bypassing opt-outs. The server already sorts
   * them to the front — the queue must show why.
   */
  isUrgent: boolean;
  /** When an admin first acknowledged it — the SLA clock's stop line. */
  firstRespondedAt?: string | null;
  /** Set once an admin has accepted, so two admins don't grab the same ticket. */
  acceptedByName?: string | null;
}

export function getSupportTickets(): Promise<SupportTicketDto[]> {
  return apiGetList<SupportTicketDto>('/api/admin/support-tickets');
}

export function resolveSupportTicket(ticketId: string): Promise<unknown> {
  return apiPost(`/api/admin/support-tickets/${ticketId}/resolve`);
}

/**
 * Stamps the admin's first response — the stop line for the urgent-ticket SLA clock.
 * Idempotent: only the first acknowledgement counts, so calling it again is harmless.
 */
export function acknowledgeSupportTicket(ticketId: string): Promise<unknown> {
  return apiPost(`/api/admin/support-tickets/${ticketId}/ack`);
}

// --- dynamic-pricing demand events -------------------------------------------
// Festivals, conferences and holiday peaks. Dynamically priced listings whose
// location matches get the uplift for the event's dates; deleting one drops
// rates back to organic demand immediately.

export interface DemandEventDto {
  id: string;
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  upliftPercent: number;
}

export interface UpsertDemandEventBody {
  name: string;
  location: string;
  startDate: string;
  endDate: string;
  /** 0–200; the server rejects anything outside that range. */
  upliftPercent: number;
}

export function getDemandEvents(): Promise<DemandEventDto[]> {
  return apiGetList<DemandEventDto>('/api/admin/demand-events');
}

export function createDemandEvent(body: UpsertDemandEventBody): Promise<DemandEventDto> {
  return apiPost<DemandEventDto>('/api/admin/demand-events', body);
}

export function deleteDemandEvent(id: string): Promise<unknown> {
  return apiDelete(`/api/admin/demand-events/${id}`);
}

export interface AuditLogDto {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: string;
  ipAddress?: string | null;
}

export function getAuditLogs(limit = 100): Promise<AuditLogDto[]> {
  return apiGetList<AuditLogDto>(`/api/admin/audit-logs?limit=${limit}`);
}
