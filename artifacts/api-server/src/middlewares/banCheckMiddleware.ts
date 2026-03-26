import { type Request, type Response, type NextFunction } from "express";
import { db, userProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const PROTECTED_PATH_PREFIXES = [
  "/api/offers",
  "/api/withdrawals",
  "/api/track",
  "/api/users/me",
  "/api/notifications",
];

export async function banCheckMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!req.isAuthenticated()) {
    next();
    return;
  }

  const isProtected = PROTECTED_PATH_PREFIXES.some((prefix) =>
    req.path.startsWith(prefix)
  );
  if (!isProtected) {
    next();
    return;
  }

  try {
    const [profile] = await db
      .select({ status: userProfilesTable.status })
      .from(userProfilesTable)
      .where(eq(userProfilesTable.userId, req.user.id));

    if (profile?.status === "banned") {
      res.status(403).json({
        error: "Account suspended. Please contact support.",
        code: "ACCOUNT_BANNED",
      });
      return;
    }
  } catch {
    next();
    return;
  }

  next();
}
