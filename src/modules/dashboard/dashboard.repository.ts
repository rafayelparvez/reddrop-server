import { getDB } from "../../config/database.js";
import { COLLECTIONS, REQUEST_STATUSES, type RequestStatus } from "../../shared/constants/index.js";
import type { DonationDocument } from "../donation/donation.types.js";
import type { FundingDocument } from "../funding/funding.types.js";
import type { UserProfile } from "../user/user.types.js";
import type { DonationDailyCount, DonationStatusCount } from "./dashboard.types.js";

export interface RawDashboardStats {
  totalUsers: number;
  totalDonors: number;
  totalSuccessfulFunding: number;
  totalDonationRequests: number;
  statusCounts: { status: RequestStatus; count: number }[];
}

export async function getStats(): Promise<RawDashboardStats> {
  const users = getDB().collection<UserProfile>(COLLECTIONS.USERS);
  const fundings = getDB().collection<FundingDocument>(COLLECTIONS.FUNDINGS);
  const donations = getDB().collection<DonationDocument>(COLLECTIONS.DONATION_REQUESTS);

  const [totalUsers, totalDonors, fundingAgg, totalDonationRequests, statusCounts] =
    await Promise.all([
      users.countDocuments({}),
      users.countDocuments({ role: "donor" }),
      fundings
        .aggregate<{ _id: null; total: number }>([
          { $match: { status: "success" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
        .toArray(),
      donations.countDocuments({}),
      donations
        .aggregate<{ _id: RequestStatus; count: number }>([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

  return {
    totalUsers,
    totalDonors,
    totalSuccessfulFunding: fundingAgg[0]?.total ?? 0,
    totalDonationRequests,
    statusCounts: statusCounts.map((row) => ({ status: row._id, count: row.count })),
  };
}

export async function getDonationStats(
  since: Date | null,
): Promise<{ byStatus: DonationStatusCount[]; daily: DonationDailyCount[] }> {
  const donations = getDB().collection<DonationDocument>(COLLECTIONS.DONATION_REQUESTS);
  const match = since ? { createdAt: { $gte: since } } : {};

  const [statusRows, dailyRows] = await Promise.all([
    donations
      .aggregate<{ _id: RequestStatus; count: number }>([
        { $match: match },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
    donations
      .aggregate<{ _id: string; count: number }>([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
  ]);

  return {
    byStatus: REQUEST_STATUSES.map((status) => ({
      status,
      count: statusRows.find((row) => row._id === status)?.count ?? 0,
    })),
    daily: dailyRows.map((row) => ({ date: row._id, count: row.count })),
  };
}
