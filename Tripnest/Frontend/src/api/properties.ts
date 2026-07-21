import type { Property } from '../types';
import { apiDelete, apiGet, apiGetList, apiPost } from './client';
import { mapProperty, type PropertyResponseDto, type WishlistItemDto } from './backend';

export async function getProperties(): Promise<Property[]> {
  const dtos = await apiGetList<PropertyResponseDto>('/api/properties');
  return dtos.map(mapProperty);
}

/**
 * Featured listings for the home page — the server's most-recent active listings,
 * server-side cached. Previously this fetched every property and sliced the first 4.
 */
export async function getFeaturedProperties(limit = 4): Promise<Property[]> {
  const dtos = await apiGetList<PropertyResponseDto>(`/api/properties/featured?limit=${limit}`);
  return dtos.map(mapProperty);
}

export async function getPropertyById(id: string): Promise<Property | undefined> {
  try {
    const dto = await apiGet<PropertyResponseDto>(`/api/properties/${id}`);
    return mapProperty(dto);
  } catch {
    return undefined;
  }
}

export async function searchProperties(location: string): Promise<Property[]> {
  const dtos = await apiGetList<PropertyResponseDto>(
    `/api/properties/search?location=${encodeURIComponent(location)}`,
  );
  return dtos.map(mapProperty);
}

/** Wishlist-backed "Saved" list: ids from /api/wishlist joined to listings. */
export async function getSavedProperties(): Promise<Property[]> {
  const [items, all] = await Promise.all([
    apiGetList<WishlistItemDto>('/api/wishlist/mine'),
    getProperties(),
  ]);
  const saved = new Set(items.map((i) => i.propertyId));
  return all.filter((p) => saved.has(p.id));
}

export function saveProperty(propertyId: string): Promise<unknown> {
  return apiPost(`/api/wishlist/${propertyId}`);
}

export function unsaveProperty(propertyId: string): Promise<unknown> {
  return apiDelete(`/api/wishlist/${propertyId}`);
}

// ---- Guest enquiry ---------------------------------------------------------------------------

/**
 * Ask the host a question about a listing without booking. Lands in the landlord's
 * inbox (`/api/landlord/inquiries`). `guestName` is only needed when the caller
 * isn't signed in — otherwise the server uses the account name.
 */
export interface CreateInquiryInput {
  propertyId: string;
  message: string;
  guestName?: string;
}

export function createInquiry(input: CreateInquiryInput): Promise<unknown> {
  return apiPost('/api/inquiries', input);
}

// ---- Pricing, quality and natural-language search --------------------------------------------

/**
 * The true all-in total for a stay: nightly subtotal (weekend rates included), cleaning
 * fee, length-of-stay discount and — when signed in — the loyalty discount. This is
 * exactly what booking will charge; nothing is added later.
 */
export interface StayQuoteDto {
  checkIn: string;
  checkOut: string;
  nights: number;
  staySubtotal: number;
  cleaningFee: number;
  lengthOfStayDiscount: number;
  loyaltyDiscount: number;
  total: number;
}

export function getStayQuote(propertyId: string, checkInISO: string, checkOutISO: string): Promise<StayQuoteDto> {
  return apiGet<StayQuoteDto>(
    `/api/properties/${propertyId}/quote?checkIn=${encodeURIComponent(checkInISO)}&checkOut=${encodeURIComponent(checkOutISO)}`,
  );
}

/** Listing quality report for the owner: score out of 100, per-check detail, AI suggestions. */
export interface QualityCheckDto {
  name: string;
  passed: boolean;
  detail: string;
}

export interface ListingQualityDto {
  score: number;
  checks: QualityCheckDto[];
  aiSuggestions: string[];
  photoNotes: string[];
}

export function getListingQualityReport(propertyId: string): Promise<ListingQualityDto> {
  return apiGet<ListingQualityDto>(`/api/properties/${propertyId}/quality-report`);
}

/** What the model understood from a plain-language query, alongside the matches. */
export interface NaturalSearchCriteriaDto {
  location?: string | null;
  minBedrooms?: number | null;
  maxBedrooms?: number | null;
  stayType?: number | null;
  propertyType?: string | null;
  amenities?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
}

export interface NaturalSearchResult {
  criteria: NaturalSearchCriteriaDto;
  results: Property[];
  totalCount: number;
}

/** e.g. "two-bed place in Osu under 500 a night with wifi". Requires AI to be configured. */
export async function searchPropertiesNatural(query: string): Promise<NaturalSearchResult> {
  const dto = await apiGet<{
    criteria: NaturalSearchCriteriaDto;
    results: PropertyResponseDto[];
    totalCount: number;
  }>(`/api/properties/search/natural?q=${encodeURIComponent(query)}`);
  return { criteria: dto.criteria, results: dto.results.map(mapProperty), totalCount: dto.totalCount };
}
