import { type Request, type Response, type NextFunction } from "express";
import { db, fraudEventsTable, userProfilesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const PRIVATE_IP_PREFIXES = [
  "10.", "127.", "::1", "169.254.", "::ffff:127.",
  "192.168.", "172.16.", "172.17.", "172.18.", "172.19.",
  "172.20.", "172.21.", "172.22.", "172.23.", "172.24.",
  "172.25.", "172.26.", "172.27.", "172.28.", "172.29.",
  "172.30.", "172.31.",
];

export function isPrivateIp(ip: string): boolean {
  return PRIVATE_IP_PREFIXES.some((prefix) => ip.startsWith(prefix));
}

export async function fraudMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (!req.isAuthenticated()) {
    next();
    return;
  }

  const userId = req.user.id;
  const ipAddress = (req.headers["x-forwarded-for"] as string)?.split(",")[0].trim() || req.ip || "unknown";

  try {
    if (isPrivateIp(ipAddress) && req.method !== "GET") {
      const [existingFraud] = await db
        .select({ id: fraudEventsTable.id })
        .from(fraudEventsTable)
        .where(eq(fraudEventsTable.userId, userId))
        .limit(1);

      if (!existingFraud) {
        await db.insert(fraudEventsTable).values({
          userId,
          type: "vpn_proxy",
          severity: "medium",
          details: `Request from private/VPN IP: ${ipAddress}`,
          ipAddress,
        });
        await db
          .update(userProfilesTable)
          .set({
            riskScore: sql`LEAST(${userProfilesTable.riskScore} + 5, 100)`,
            lastIp: ipAddress,
          })
          .where(eq(userProfilesTable.userId, userId));
      }
    } else {
      await db
        .update(userProfilesTable)
        .set({ lastIp: ipAddress })
        .where(eq(userProfilesTable.userId, userId));
    }
  } catch (err) {
    if (err instanceof Error) {
      logger.error({ error: err.message }, "Fraud middleware error");
    }
  }

  next();
}
