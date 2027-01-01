import type { RequestStatus } from "../../shared/constants/index.js";
import * as dashboardRepository from "./dashboard.repository.js";
import type { DashboardStats, DashboardPeriod, DonationStats } from "./dashboard.types.js";
import { parseDashboardPeriod } from "./dashboard.validation.js";

const PERIOD_DAYS: Record<Exclude<DashboardPeriod, "all">, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

export async function getStats(): Promise<DashboardStats> {
  const raw = await dashboardRepository.getStats();
  const byStatus: Record<RequestStatus, number> = {
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  };
  for (const row of raw.statusCounts) byStatus[row.status] = row.count;

  return {
    totalUsers: raw.totalUsers,
    totalDonors: raw.totalDonors,
    totalSuccessfulFunding: raw.totalSuccessfulFunding,
    totalDonationRequests: raw.totalDonationRequests,
    donationRequestsByStatus: byStatus,
  };
}

export async function getDonationStats(query: unknown): Promise<DonationStats> {
  const period = parseDashboardPeriod(query);
  const since =
    period === "all"
      ? null
      : new Date(Date.now() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000);

  const { byStatus, daily } = await dashboardRepository.getDonationStats(since);
  return {
    period,
    total: byStatus.reduce((sum, row) => sum + row.count, 0),
    byStatus,
    daily,
  };
}
