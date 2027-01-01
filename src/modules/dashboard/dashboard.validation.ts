import { z } from "zod";
import { BadRequestError } from "../../shared/utils/app-error.js";
import { DASHBOARD_PERIODS, type DashboardPeriod } from "./dashboard.types.js";

const periodQuerySchema = z.object({
  period: z.enum(DASHBOARD_PERIODS).default("30d"),
});

export function parseDashboardPeriod(query: unknown): DashboardPeriod {
  const result = periodQuerySchema.safeParse(query);
  if (!result.success) {
    throw new BadRequestError(
      "Invalid query parameters",
      result.error.issues.map((issue) => ({
        field: ["query", ...issue.path].join("."),
        message: issue.message,
      })),
    );
  }
  return result.data.period;
}
