import bcrypt from "bcryptjs";
import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable, userProfilesTable, offerClicksTable, conversionsTable, withdrawalsTable } from "@workspace/db";
import { eq, desc, sql, count } from "drizzle-orm";

const router: IRouter = Router();

router.get("/users/me", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;

  let [profile] = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.userId, userId));

  if (!profile) {
    await db.insert(userProfilesTable).values({ userId }).onConflictDoNothing();
    [profile] = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.userId, userId));
  }

  res.json({
    id: req.user.id,
    email: req.user.email,
    firstName: req.user.firstName,
    lastName: req.user.lastName,
    profileImageUrl: req.user.profileImageUrl,
    balance: parseFloat(profile?.balance ?? "0"),
    pendingBalance: parseFloat(profile?.pendingBalance ?? "0"),
    totalEarned: parseFloat(profile?.totalEarned ?? "0"),
    totalWithdrawn: parseFloat(profile?.totalWithdrawn ?? "0"),
    status: profile?.status ?? "active",
    riskScore: profile?.riskScore ?? 0,
    isAdmin: profile?.isAdmin ?? false,
    createdAt: profile?.updatedAt ?? new Date(),
  });
});

router.put("/users/me", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { firstName, lastName } = req.body;
  const userId = req.user.id;

  const [updated] = await db
    .update(usersTable)
    .set({
      firstName: firstName ?? req.user.firstName,
      lastName: lastName ?? req.user.lastName,
      updatedAt: new Date(),
    })
    .where(eq(usersTable.id, userId))
    .returning();

  let [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, userId));
  if (!profile) {
    await db.insert(userProfilesTable).values({ userId }).onConflictDoNothing();
    [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, userId));
  }

  res.json({
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    profileImageUrl: updated.profileImageUrl,
    balance: parseFloat(profile?.balance ?? "0"),
    pendingBalance: parseFloat(profile?.pendingBalance ?? "0"),
    totalEarned: parseFloat(profile?.totalEarned ?? "0"),
    totalWithdrawn: parseFloat(profile?.totalWithdrawn ?? "0"),
    status: profile?.status ?? "active",
    riskScore: profile?.riskScore ?? 0,
    isAdmin: profile?.isAdmin ?? false,
    createdAt: updated.createdAt,
  });
});

router.put("/users/me/password", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: "Both current and new password are required" });
    return;
  }
  if (newPassword.length < 6) {
    res.status(400).json({ error: "New password must be at least 6 characters" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user.id));
  if (!user || !user.passwordHash) {
    res.status(400).json({ error: "No password set on this account" });
    return;
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Current password is incorrect" });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.update(usersTable).set({ passwordHash, updatedAt: new Date() }).where(eq(usersTable.id, req.user.id));

  res.json({ success: true });
});

router.get("/users/me/balance", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;

  let [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, userId));
  if (!profile) {
    await db.insert(userProfilesTable).values({ userId }).onConflictDoNothing();
    [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, userId));
  }

  res.json({
    balance: parseFloat(profile?.balance ?? "0"),
    pendingBalance: parseFloat(profile?.pendingBalance ?? "0"),
    totalEarned: parseFloat(profile?.totalEarned ?? "0"),
    totalWithdrawn: parseFloat(profile?.totalWithdrawn ?? "0"),
  });
});

router.get("/users/me/activity", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "20"))));
  const offset = (page - 1) * limit;

  const [clicks, conversions, withdrawals] = await Promise.all([
    db
      .select()
      .from(offerClicksTable)
      .where(eq(offerClicksTable.userId, userId)),
    db
      .select()
      .from(conversionsTable)
      .where(eq(conversionsTable.userId, userId)),
    db
      .select()
      .from(withdrawalsTable)
      .where(eq(withdrawalsTable.userId, userId)),
  ]);

  const allItems = [
    ...clicks.map((c) => ({
      id: c.id,
      type: "click" as const,
      description: `Started offer #${c.offerId}`,
      amount: 0,
      status: c.status,
      createdAt: c.createdAt,
    })),
    ...conversions.map((c) => ({
      id: c.id,
      type: "conversion" as const,
      description: `Offer reward`,
      amount: parseFloat(String(c.amount ?? "0")),
      status: c.status,
      createdAt: c.createdAt,
    })),
    ...withdrawals.map((w) => ({
      id: w.id,
      type: "withdrawal" as const,
      description: `Withdrawal via ${w.method}`,
      amount: -parseFloat(String(w.amount ?? "0")),
      status: w.status,
      createdAt: w.createdAt,
    })),
  ].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());

  const total = allItems.length;
  const items = allItems.slice(offset, offset + limit);

  res.json({ items, total, page, limit });
});

export default router;
