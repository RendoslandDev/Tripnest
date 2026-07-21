import { apiGet, apiGetList, apiPatch, apiPost } from './client';

// Caretaker workspace: service requests raised against the caller's
// assignments. GET /mine is role-aware server-side (caretaker sees requests
// on their assignments; requesters see the ones they raised).

export interface ServiceRequestDto {
  serviceRequestId: string;
  caretakerId: string;
  requestedByUserId: string;
  /** Display name of whoever raised the request; absent on older servers. */
  requestedByName?: string | null;
  propertyId: string;
  serviceType: string;
  description: string;
  status: string; // "Pending" | "Accepted" | "InProgress" | "Completed" | "Cancelled"
  rating?: number | null;
  reviewComment?: string | null;
  createdAt: string;
  completedAt?: string | null;
}

export function getMyServiceRequests(): Promise<ServiceRequestDto[]> {
  return apiGetList<ServiceRequestDto>('/api/caretakers/service-requests/mine');
}

export function acceptServiceRequest(id: string): Promise<unknown> {
  return apiPatch(`/api/caretakers/service-requests/${id}/accept`);
}

/** Turn down a pending request — the counterpart to accept, so it isn't left hanging. */
export function declineServiceRequest(id: string): Promise<ServiceRequestDto> {
  return apiPatch<ServiceRequestDto>(`/api/caretakers/service-requests/${id}/decline`);
}

/** The requester rates a completed job; feeds the caretaker's directory rating. */
export function reviewServiceRequest(id: string, rating: number, comment?: string): Promise<ServiceRequestDto> {
  return apiPost<ServiceRequestDto>(`/api/caretakers/service-requests/${id}/review`, { rating, comment });
}

/** The server Enum.TryParses this, so the PascalCase names are the contract. */
export type ServiceRequestStatus = 'InProgress' | 'Completed' | 'Cancelled';

export function updateServiceRequestStatus(id: string, status: ServiceRequestStatus): Promise<unknown> {
  return apiPatch(`/api/caretakers/service-requests/${id}/status`, { status });
}

// ---- Self-service (the caretaker's own profile) ---------------------------------------------

export interface CaretakerProfileDto {
  caretakerId: string;
  userId: string;
  status: number; // 0 Active, 1 Inactive, 2 Suspended
  monthlyCompensation?: number | null;
  responsibilities: string;
  bio?: string | null;
  serviceArea?: string | null;
}

export function getMyCaretakerProfile(): Promise<CaretakerProfileDto> {
  return apiGet<CaretakerProfileDto>('/api/caretakers/me');
}

/** Flip availability: Active (0) takes new work, Inactive (1) pauses new requests. */
export function setMyAvailability(active: boolean): Promise<unknown> {
  return apiPatch('/api/caretakers/me/availability', { status: active ? 0 : 1 });
}

/** A caretaker's public directory profile by id (for the landlord picking one). */
export function getCaretaker(caretakerId: string): Promise<CaretakerProfileDto> {
  return apiGet<CaretakerProfileDto>(`/api/caretakers/${caretakerId}`);
}

// ---- Assignments (landlord side) -------------------------------------------------------------
// PropertyCaretakerAssignment — not the caretaker's own PropertyId — is the source of truth for
// which properties a caretaker currently serves; one caretaker can hold several at once.

export interface CaretakerAssignmentDto {
  assignmentId: string;
  propertyId: string;
  caretakerId: string;
  assignedByUserId: string;
  isActive: boolean;
  assignedAt: string;
  endedAt?: string | null;
}

/** Assignments for the caller — their own if a caretaker, their properties' if a landlord. */
export function getMyAssignments(): Promise<CaretakerAssignmentDto[]> {
  return apiGetList<CaretakerAssignmentDto>('/api/caretakers/assignments/mine');
}

export function assignCaretaker(propertyId: string, caretakerId: string): Promise<CaretakerProfileDto> {
  return apiPost<CaretakerProfileDto>('/api/caretakers/assign', { propertyId, caretakerId });
}

export function unassignCaretaker(propertyId: string, caretakerId: string): Promise<CaretakerProfileDto> {
  return apiPost<CaretakerProfileDto>('/api/caretakers/unassign', { propertyId, caretakerId });
}
