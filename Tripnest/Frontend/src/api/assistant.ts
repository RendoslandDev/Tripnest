import { ApiError, apiGet, apiGetList, apiPost } from './client';
import {
  timeAgo,
  type AssistantHistoryItemDto,
  type AssistantReplyResponseDto,
} from './backend';

export interface AssistantMessage {
  id: string | number;
  fromMe: boolean;
  text: string;
  time: string;
  /** Set when this turn was escalated to human support. */
  supportTicketId?: string;
}

export interface AssistantReply {
  answer: string;
  escalated: boolean;
  supportConversationId: string | null;
  supportTicketId: string | null;
  /**
   * True when the user has been queued for a human and nobody has accepted yet.
   * Show a "connecting you to customer care" wait and poll `getSupportStatus`
   * with `supportTicketId` until the state leaves "waiting".
   */
  awaitingAgent: boolean;
}

function toReply(dto: AssistantReplyResponseDto): AssistantReply {
  return {
    answer: dto.answer,
    escalated: dto.escalated,
    supportConversationId: dto.supportConversationId ?? null,
    supportTicketId: dto.supportTicketId ?? null,
    awaitingAgent: dto.awaitingAgent ?? false,
  };
}

/**
 * Ask the platform assistant a question (2–2000 chars).
 *
 * This no longer fails when the AI is unconfigured or returns something unusable —
 * the server queues the user for a human instead and answers with
 * `awaitingAgent: true`. Treat that as "connecting", not as an error.
 */
export async function askAssistant(question: string): Promise<AssistantReply> {
  return toReply(await apiPost<AssistantReplyResponseDto>('/api/assistant/ask', { question }));
}

/**
 * Reach a human directly, skipping the AI entirely. Files a support ticket and opens a
 * live admin chat, so it works even when the assistant is down or rate-limited.
 */
export async function contactSupport(message?: string): Promise<AssistantReply> {
  return toReply(await apiPost<AssistantReplyResponseDto>('/api/assistant/contact-support', { message }));
}

/** Where a queued request stands while the user waits. */
export interface SupportStatus {
  ticketId: string;
  /** "waiting" → "accepted" → "resolved". */
  state: 'waiting' | 'accepted' | 'resolved' | string;
  /** The agent who picked it up, once someone has. */
  agentName: string | null;
  /** The chat to open once accepted. */
  conversationId: string | null;
  /** Stops climbing once accepted, so it reads as either "waiting 2m" or "answered in 2m". */
  waitingSeconds: number;
  createdAt: string;
  acceptedAt: string | null;
}

export function getSupportStatus(ticketId: string): Promise<SupportStatus> {
  return apiGet<SupportStatus>(`/api/assistant/support/${ticketId}/status`);
}

/** Admin-only: claim a queued request. First accept wins; calling it again is harmless. */
export function acceptSupportRequest(ticketId: string): Promise<SupportStatus> {
  return apiPost<SupportStatus>(`/api/assistant/support/${ticketId}/accept`);
}

/** The caller's conversation with the assistant, oldest first. */
export async function getAssistantHistory(limit = 50): Promise<AssistantMessage[]> {
  const dtos = await apiGetList<AssistantHistoryItemDto>(`/api/assistant/history?limit=${limit}`);
  return dtos.map((dto) => ({
    id: dto.id,
    fromMe: dto.isFromUser,
    text: dto.content,
    time: timeAgo(dto.createdAt),
    supportTicketId: dto.supportTicketId ?? undefined,
  }));
}

/**
 * Friendly copy for AI endpoint failures. The backend's 400s carry a clear
 * message in the envelope ("not configured", "unavailable right now"), but the
 * `ai` rate limiter rejects 429s with an empty body — supply our own copy.
 */
export function aiErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.statusCode === 429) return 'You’re sending requests too quickly — please wait a minute and try again.';
    if (err.statusCode === 400) return err.message;
  }
  return 'Something went wrong. Please try again.';
}
