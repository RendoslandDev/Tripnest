import { apiGet } from './client';

// Server-declared app configuration: the enum vocabularies the UI should offer, and the
// map tiles to render. Fetching these instead of hardcoding them means a backend change
// (a new service type, a different tile provider) doesn't need a frontend release.
//
// Anonymous and server-side cached, so it's safe to call before sign-in.

export interface MapConfigDto {
  provider: string;
  tileUrl: string;
  attribution: string;
  maxZoom: number;
}

export interface AppConfigDto {
  appName: string;
  stayTypes: string[];
  serviceTypes: string[];
  maintenanceCategories: string[];
  map: MapConfigDto;
}

export function getAppConfig(): Promise<AppConfigDto> {
  return apiGet<AppConfigDto>('/api/config/app-info');
}
