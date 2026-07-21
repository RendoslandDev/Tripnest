import { apiGet } from './client';

// Wire shapes of the role home dashboards. Sources:
// PersonalDashboardController (agent/caretaker) and DashboardController (admin stats).

export interface AgentDashboardDto {
  totalWalkthroughs: number;
  propertiesWithWalkthroughs: number;
  propertiesWithoutWalkthroughs: number;
  recentWalkthroughsCount: number;
  recentActivity: {
    lastWalkthroughDate: string | null;
    totalVideoHours: number;
  };
}

/**
 * Mirrors CaretakerDashboardResponse exactly.
 *
 * This previously declared `earningsThisMonth` and `recentActivity`, neither of which the
 * server has ever sent — so the dashboard crashed reading `recentActivity.message` off
 * undefined. The real fields are below.
 */
export interface CaretakerDashboardDto {
  totalServiceRequests: number;
  activeServiceRequests: number;
  completedServiceRequests: number;
  pendingRequests: number;
  /** Jobs finished this calendar month. */
  completedThisMonth: number;
  averageRating: number;
  totalReviews: number;
  /** Contracted monthly compensation summed across active engagements — not cash received. */
  monthlyCompensation: number;
  activeEngagements: number;
}

export interface AdminStatsDto {
  totalUsers: number;
  totalTenants: number;
  totalLandlords: number;
  totalAgents: number;
  totalCaretakers: number;
  verifiedUsers: number;
  pendingVerifications: number;
  totalProperties: number;
  activeProperties: number;
  pendingWalkthroughs: number;
  totalBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalEscrowHeld: number;
  totalEscrowReleased: number;
  openDisputes: number;
  openMaintenanceRequests: number;
  activeServiceRequests: number;
}

export const getAgentDashboard = () =>
  apiGet<AgentDashboardDto>('/api/personaldashboard/agent');

export const getCaretakerDashboard = () =>
  apiGet<CaretakerDashboardDto>('/api/personaldashboard/caretaker');

export const getAdminStats = () =>
  apiGet<AdminStatsDto>('/api/admin/stats');

/**
 * Landlord home dashboard: portfolio counts, booking funnel, escrow position and the
 * five most recent listings.
 *
 * `pendingWalkthroughs` counts properties that HAVE a walkthrough (the name is the
 * server's), and `escrowHeld` is money still in escrow — not earnings.
 */
export interface LandlordDashboardDto {
  totalProperties: number;
  activeProperties: number;
  totalBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  pendingWalkthroughs: number;
  escrowHeld: number;
  escrowReleased: number;
  openDisputes: number;
  recentProperties: {
    id: string;
    title: string;
    status: number;
    dailyRate?: number | null;
    monthlyRent: number;
  }[];
}

export const getLandlordDashboard = () =>
  apiGet<LandlordDashboardDto>('/api/personaldashboard/landlord');
