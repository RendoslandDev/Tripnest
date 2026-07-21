import { apiGetList } from './client';

// Global search across listings, agents and caretakers — one query, mixed results,
// for a single search bar rather than three separate ones. Server-side cached.

export type GlobalSearchType = 'property' | 'agent' | 'caretaker';

export interface GlobalSearchResultDto {
  id: string;
  /** "property" | "agent" | "caretaker" — decides which route the result links to. */
  type: string;
  title: string;
  subtitle: string;
  thumbnailUrl?: string | null;
}

/**
 * Search everything, or one entity type when `type` is given. An empty query
 * returns nothing rather than the whole catalogue.
 */
export function globalSearch(query: string, type?: GlobalSearchType): Promise<GlobalSearchResultDto[]> {
  const params = new URLSearchParams({ q: query });
  if (type) params.set('type', type);
  return apiGetList<GlobalSearchResultDto>(`/api/search?${params.toString()}`);
}
