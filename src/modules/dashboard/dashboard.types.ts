import type { RequestStatus } from "../../shared/constants/index.js";

export const DASHBOARD_PERIODS = ["7d", "30d", "90d", "all"] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

export interface DashboardStats {
  totalUsers: number;
  totalDonors: number;
  totalSuccessfulFunding: number;
  totalDonationRequests: number;
  donationRequestsByStatus: Record<RequestStatus, number>;
}

export interface DonationStatusCount {
  status: RequestStatus;
  count: number;
}

export interface DonationDailyCount {
  date: string;
  count: number;
}

export interface DonationStats {
  period: DashboardPeriod;
  total: number;
  byStatus: DonationStatusCount[];
  daily: DonationDailyCount[];
}
