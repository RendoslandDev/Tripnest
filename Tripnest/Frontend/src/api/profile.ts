import { apiDownload, apiGet, apiPost, apiPut, apiUpload } from './client';

// Own-profile endpoints (api/profile). Email is not editable server-side; the
// PUT accepts name/phone/bio/username/preferredLanguage only.

export interface ProfileMeDto {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: number;
  isVerified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  tripNestId?: string | null;
  profilePhotoPath?: string | null;
  username?: string | null;
  bio?: string | null;
}

export function getMyProfile(): Promise<ProfileMeDto> {
  return apiGet<ProfileMeDto>('/api/profile/me');
}

export interface UpdateProfileInput {
  fullName?: string;
  phone?: string;
  bio?: string;
  username?: string;
  /** Language: 0 English, 1 Twi, 2 Ga, 3 French. */
  preferredLanguage?: number;
}

export function updateMyProfile(patch: UpdateProfileInput): Promise<unknown> {
  return apiPut('/api/profile/me', patch);
}

/** Returns the stored photo path (servable once Core exposes /uploads). */
export async function uploadProfilePhoto(photo: File): Promise<string> {
  const form = new FormData();
  form.append('photo', photo);
  const res = await apiUpload<{ photoPath: string }>('/api/profile/photo', form);
  return res.photoPath;
}

// ---- Signature (what lands on agreements) --------------------------------------------------

export interface SignatureInfo {
  hasSignature: boolean;
  updatedAt?: string | null;
  /** Changes are guarded by a cooldown; before this date a replacement is refused. */
  editableFrom?: string | null;
}

export function getSignatureInfo(): Promise<SignatureInfo> {
  return apiGet<SignatureInfo>('/api/profile/signature');
}

/**
 * Sets the signature image. The FIRST upload is free; replacing it requires the account password
 * (plus Ghana Card number once identity-verified) and the 30-day cooldown — signatures land on
 * contracts, so changes must be deliberate.
 */
export function uploadSignature(file: File, password?: string, ghanaCardNumber?: string): Promise<unknown> {
  const form = new FormData();
  form.append('signature', file);
  if (password) form.append('password', password);
  if (ghanaCardNumber) form.append('ghanaCardNumber', ghanaCardNumber);
  return apiUpload('/api/profile/signature', form);
}

// ---- Student status (unlocks the student discount) -----------------------------------------

export interface StudentStatus {
  studentEmail?: string | null;
  isVerifiedStudent: boolean;
  verifiedAt?: string | null;
  expiresAt?: string | null;
}

export function getStudentStatus(): Promise<StudentStatus> {
  return apiGet<StudentStatus>('/api/auth/student');
}

/** Emails a code to the academic address (non-academic domains are rejected server-side). */
export function sendStudentOtp(studentEmail: string): Promise<unknown> {
  return apiPost('/api/auth/student/send-otp', { studentEmail });
}

export function verifyStudentOtp(code: string): Promise<unknown> {
  return apiPost('/api/auth/student/verify-otp', { code });
}

// ---- Verified-member ID card ------------------------------------------------------------------

/**
 * Downloads the TripNest member ID card as a PDF. Requires a verified identity — the server
 * 400s with an explanatory message when `isVerified` is false or no TripNestId was minted.
 *
 * This is the TripNest credential, NOT the Ghana Card: Core never serves Ghana Card imagery.
 */
export function downloadIdCard(tripNestId?: string | null): Promise<void> {
  const name = tripNestId ? `tripnest-id-${tripNestId}.pdf` : 'tripnest-id-card.pdf';
  return apiDownload('/api/profile/id-card', name);
}

/**
 * The identity encoded in the current JWT (id, name, email, role). Cheap — it reads the
 * token's claims and never touches the database.
 *
 * Prefer `getMyProfile()` for anything the user can change or that must be current:
 * verification flags and profile edits live in the DB and won't be reflected here until
 * the token is reissued.
 */
export interface AuthClaimsDto {
  userId: string;
  fullName: string;
  email: string;
  role: number;
}

export function getAuthClaims(): Promise<AuthClaimsDto> {
  return apiGet<AuthClaimsDto>('/api/auth/me');
}

// ---- EULA acceptance ------------------------------------------------------------------------

/** Records that the caller accepted a EULA version. The server stamps the time for the audit trail. */
export function acceptEula(version: string): Promise<unknown> {
  return apiPost('/api/profile/eula/accept', { version });
}
