import { Router, type IRouter, type Request, type Response } from "express";
import type { AuthUser } from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { getAllSettings, setCfg } from "../lib/config.js";
import {
  db,
  usersTable,
  userProfilesTable,
  offersTable,
  offerClicksTable,
  conversionsTable,
  withdrawalsTable,
  fraudEventsTable,
  adminLogsTable,
  notificationsTable,
  platformSettingsTable,
  offerwallNetworksTable,
} from "@workspace/db";
import { eq, count, desc, and, sql, or, ilike } from "drizzle-orm";

const router: IRouter = Router();

async function requireAdmin(req: Request, res: Response): Promise<AuthUser | null> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  const adminUser: AuthUser = req.user;
  const [profile] = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.userId, adminUser.id));
  if (!profile?.isAdmin) {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }
  return adminUser;
}

router.get("/admin/stats", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const [totalUsersResult] = await db.select({ value: count() }).from(usersTable);
  const [activeUsersResult] = await db
    .select({ value: count() })
    .from(userProfilesTable)
    .where(eq(userProfilesTable.status, "active"));
  const [totalOffersResult] = await db.select({ value: count() }).from(offersTable);
  const [totalConversionsResult] = await db.select({ value: count() }).from(conversionsTable).where(eq(conversionsTable.status, "completed"));
  const [pendingWithdrawalsResult] = await db.select({ value: count() }).from(withdrawalsTable).where(eq(withdrawalsTable.status, "pending"));
  const [fraudAlertsResult] = await db.select({ value: count() }).from(fraudEventsTable).where(eq(fraudEventsTable.resolved, false));

  const totalRevenueResult = await db
    .select({ total: sql`COALESCE(SUM(${conversionsTable.amount}), 0)` })
    .from(conversionsTable)
    .where(eq(conversionsTable.status, "completed"));

  const totalRevenue = parseFloat(String(totalRevenueResult[0]?.total ?? 0));

  res.json({
    totalUsers: totalUsersResult.value,
    activeUsers: activeUsersResult.value,
    totalOffers: totalOffersResult.value,
    totalConversions: totalConversionsResult.value,
    totalRevenue,
    pendingWithdrawals: pendingWithdrawalsResult.value,
    fraudAlerts: fraudAlertsResult.value,
  });
});

router.get("/admin/users", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;
  const search = req.query.search as string | undefined;
  const statusFilter = req.query.status as string | undefined;

  const whereConditions = [];
  if (search) {
    whereConditions.push(
      or(
        ilike(usersTable.email, `%${search}%`),
        ilike(usersTable.firstName, `%${search}%`),
        ilike(usersTable.lastName, `%${search}%`)
      )
    );
  }
  if (statusFilter) {
    whereConditions.push(eq(userProfilesTable.status, statusFilter as "active" | "warned" | "banned"));
  }

  const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

  const [users, [{ value: total }]] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        createdAt: usersTable.createdAt,
        balance: userProfilesTable.balance,
        totalEarned: userProfilesTable.totalEarned,
        totalWithdrawn: userProfilesTable.totalWithdrawn,
        status: userProfilesTable.status,
        riskScore: userProfilesTable.riskScore,
        isAdmin: userProfilesTable.isAdmin,
      })
      .from(usersTable)
      .leftJoin(userProfilesTable, eq(usersTable.id, userProfilesTable.userId))
      .where(whereClause)
      .orderBy(desc(usersTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ value: count() })
      .from(usersTable)
      .leftJoin(userProfilesTable, eq(usersTable.id, userProfilesTable.userId))
      .where(whereClause),
  ]);

  res.json({
    items: users.map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      balance: parseFloat(String(u.balance ?? "0")),
      totalEarned: parseFloat(String(u.totalEarned ?? "0")),
      totalWithdrawn: parseFloat(String(u.totalWithdrawn ?? "0")),
      status: u.status ?? "active",
      riskScore: u.riskScore ?? 0,
      isAdmin: u.isAdmin ?? false,
      createdAt: u.createdAt,
    })),
    total,
    page,
    limit,
  });
});

router.put("/admin/users/:userId/status", async (req: Request, res: Response) => {
  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  const userId = String(req.params.userId);
  const { status } = req.body;

  if (userId === adminUser.id) {
    res.status(400).json({ error: "You cannot change your own account status" });
    return;
  }

  const validStatuses = ["active", "warned", "banned"];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  await db
    .update(userProfilesTable)
    .set({ status })
    .where(eq(userProfilesTable.userId, userId));

  await db.insert(adminLogsTable).values({
    adminId: adminUser.id,
    action: "update_user_status",
    targetId: userId,
    targetType: "user",
    details: { status, note: req.body.note },
  });

  if (status === "banned") {
    await db.insert(notificationsTable).values({
      userId,
      title: "Account Suspended",
      message: "Your account has been suspended. Please contact support for assistance.",
      type: "error",
    });
  } else if (status === "warned") {
    await db.insert(notificationsTable).values({
      userId,
      title: "Account Warning",
      message: "Your account has received a warning. Please review our terms of service.",
      type: "warning",
    });
  }

  const [user] = await db.select({
    id: usersTable.id,
    email: usersTable.email,
    firstName: usersTable.firstName,
    lastName: usersTable.lastName,
    createdAt: usersTable.createdAt,
    balance: userProfilesTable.balance,
    status: userProfilesTable.status,
    riskScore: userProfilesTable.riskScore,
    isAdmin: userProfilesTable.isAdmin,
  }).from(usersTable)
    .leftJoin(userProfilesTable, eq(usersTable.id, userProfilesTable.userId))
    .where(eq(usersTable.id, userId));

  res.json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    balance: parseFloat(String(user.balance ?? "0")),
    status: user.status ?? "active",
    riskScore: user.riskScore ?? 0,
    isAdmin: user.isAdmin ?? false,
    createdAt: user.createdAt,
  });
});

router.post("/admin/users/:userId/adjust-balance", async (req: Request, res: Response) => {
  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  const userId = String(req.params.userId);
  const { amount, note } = req.body;
  const parsedAmount = parseFloat(amount);

  if (isNaN(parsedAmount) || parsedAmount === 0) {
    res.status(400).json({ error: "Invalid amount" });
    return;
  }

  const [updated] = await db
    .update(userProfilesTable)
    .set({
      balance: sql`${userProfilesTable.balance} + ${parsedAmount}`,
      totalEarned: parsedAmount > 0
        ? sql`${userProfilesTable.totalEarned} + ${parsedAmount}`
        : userProfilesTable.totalEarned,
    })
    .where(
      parsedAmount < 0
        ? sql`${userProfilesTable.userId} = ${userId} AND CAST(${userProfilesTable.balance} AS NUMERIC) >= ${Math.abs(parsedAmount)}`
        : eq(userProfilesTable.userId, userId)
    )
    .returning();

  if (!updated) {
    res.status(400).json({ error: "User not found or insufficient balance" });
    return;
  }

  await db.insert(adminLogsTable).values({
    adminId: adminUser.id,
    action: parsedAmount > 0 ? "add_balance" : "deduct_balance",
    targetId: userId,
    targetType: "user",
    details: { amount: parsedAmount, note: note ?? null },
  });

  await db.insert(notificationsTable).values({
    userId,
    title: parsedAmount > 0 ? "Points Added" : "Points Deducted",
    message: parsedAmount > 0
      ? `An admin has added $${parsedAmount.toFixed(2)} to your account.${note ? ` Note: ${note}` : ""}`
      : `An admin has deducted $${Math.abs(parsedAmount).toFixed(2)} from your account.${note ? ` Reason: ${note}` : ""}`,
    type: parsedAmount > 0 ? "success" : "warning",
  });

  res.json({
    balance: parseFloat(String(updated.balance ?? "0")),
    totalEarned: parseFloat(String(updated.totalEarned ?? "0")),
  });
});

router.get("/admin/offers", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;

  const items = await db.select().from(offersTable).limit(limit).offset(offset).orderBy(desc(offersTable.createdAt));
  const [{ value: total }] = await db.select({ value: count() }).from(offersTable);

  res.json({
    items: items.map(formatOffer),
    total,
    page,
    limit,
  });
});

router.post("/admin/offers", async (req: Request, res: Response) => {
  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  const { title, description, category, payout, imageUrl, offerUrl, difficulty, estimatedTime, isActive } = req.body;
  if (!title || !description || !category || !payout || !offerUrl) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [offer] = await db.insert(offersTable).values({
    title,
    description,
    category,
    payout: String(payout),
    imageUrl: imageUrl ?? null,
    offerUrl,
    difficulty: difficulty ?? "medium",
    estimatedTime: estimatedTime ?? null,
    isActive: isActive !== false,
  }).returning();

  await db.insert(adminLogsTable).values({
    adminId: adminUser.id,
    action: "create_offer",
    targetId: String(offer.id),
    targetType: "offer",
    details: { title },
  });

  res.status(201).json(formatOffer(offer));
});

router.put("/admin/offers/:offerId", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const offerId = parseInt(String(req.params.offerId));
  const updates: Partial<typeof offersTable.$inferInsert> = {};

  if (req.body.title !== undefined) updates.title = req.body.title;
  if (req.body.description !== undefined) updates.description = req.body.description;
  if (req.body.category !== undefined) updates.category = req.body.category;
  if (req.body.payout !== undefined) updates.payout = String(req.body.payout);
  if (req.body.imageUrl !== undefined) updates.imageUrl = req.body.imageUrl;
  if (req.body.offerUrl !== undefined) updates.offerUrl = req.body.offerUrl;
  if (req.body.difficulty !== undefined) updates.difficulty = req.body.difficulty;
  if (req.body.estimatedTime !== undefined) updates.estimatedTime = req.body.estimatedTime;
  if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;

  const [offer] = await db
    .update(offersTable)
    .set(updates)
    .where(eq(offersTable.id, offerId))
    .returning();

  if (!offer) {
    res.status(404).json({ error: "Offer not found" });
    return;
  }

  res.json(formatOffer(offer));
});

router.delete("/admin/offers/:offerId", async (req: Request, res: Response) => {
  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  const offerId = parseInt(String(req.params.offerId));
  await db.delete(offersTable).where(eq(offersTable.id, offerId));

  await db.insert(adminLogsTable).values({
    adminId: adminUser.id,
    action: "delete_offer",
    targetId: String(offerId),
    targetType: "offer",
    details: {},
  });

  res.json({ success: true });
});

router.get("/admin/withdrawals", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;
  const statusFilter = req.query.status as string | undefined;

  const conditions = statusFilter ? [eq(withdrawalsTable.status, statusFilter)] : [];

  const items = await db
    .select({
      id: withdrawalsTable.id,
      userId: withdrawalsTable.userId,
      userEmail: usersTable.email,
      amount: withdrawalsTable.amount,
      method: withdrawalsTable.method,
      address: withdrawalsTable.address,
      status: withdrawalsTable.status,
      adminNote: withdrawalsTable.adminNote,
      createdAt: withdrawalsTable.createdAt,
    })
    .from(withdrawalsTable)
    .leftJoin(usersTable, eq(withdrawalsTable.userId, usersTable.id))
    .where(and(...conditions))
    .orderBy(desc(withdrawalsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ value: total }] = await db.select({ value: count() }).from(withdrawalsTable).where(and(...conditions));

  res.json({
    items: items.map((w) => ({
      ...w,
      amount: parseFloat(String(w.amount)),
    })),
    total,
    page,
    limit,
  });
});

router.put("/admin/withdrawals/:withdrawalId/status", async (req: Request, res: Response) => {
  const adminUser = await requireAdmin(req, res);
  if (!adminUser) return;

  const withdrawalId = parseInt(String(req.params.withdrawalId));
  const { status, note } = req.body;

  const validStatuses = ["approved", "rejected"];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const withdrawal = await db.transaction(async (tx) => {
    const [w] = await tx
      .update(withdrawalsTable)
      .set({ status, adminNote: note ?? null })
      .where(eq(withdrawalsTable.id, withdrawalId))
      .returning();

    if (!w) return null;

    if (status === "rejected") {
      const amount = parseFloat(String(w.amount));
      await tx.update(userProfilesTable).set({
        balance: sql`${userProfilesTable.balance} + ${amount}`,
        totalWithdrawn: sql`GREATEST(CAST(${userProfilesTable.totalWithdrawn} AS NUMERIC) - ${amount}, 0)`,
      }).where(eq(userProfilesTable.userId, w.userId));
    }

    return w;
  });

  if (!withdrawal) {
    res.status(404).json({ error: "Withdrawal not found" });
    return;
  }

  if (status === "rejected") {
    const amount = parseFloat(String(withdrawal.amount));
    await db.insert(notificationsTable).values({
      userId: withdrawal.userId,
      title: "Withdrawal Rejected",
      message: `Your withdrawal of $${amount.toFixed(2)} was rejected. ${note ? `Reason: ${note}` : ""}`,
      type: "error",
    });
  } else if (status === "approved") {
    await db.insert(notificationsTable).values({
      userId: withdrawal.userId,
      title: "Withdrawal Approved",
      message: `Your withdrawal of $${parseFloat(String(withdrawal.amount)).toFixed(2)} has been approved and is being processed.`,
      type: "success",
    });
  }

  await db.insert(adminLogsTable).values({
    adminId: adminUser.id,
    action: "update_withdrawal_status",
    targetId: String(withdrawalId),
    targetType: "withdrawal",
    details: { status, note },
  });

  res.json({
    ...withdrawal,
    amount: parseFloat(String(withdrawal.amount)),
  });
});

router.get("/admin/conversions", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;
  const statusFilter = req.query.status as string | undefined;

  const conditions = statusFilter ? [eq(conversionsTable.status, statusFilter)] : [];

  const items = await db
    .select({
      id: conversionsTable.id,
      clickId: conversionsTable.clickId,
      userId: conversionsTable.userId,
      offerId: conversionsTable.offerId,
      offerTitle: offersTable.title,
      amount: conversionsTable.amount,
      status: conversionsTable.status,
      createdAt: conversionsTable.createdAt,
    })
    .from(conversionsTable)
    .leftJoin(offersTable, eq(conversionsTable.offerId, offersTable.id))
    .where(and(...conditions))
    .orderBy(desc(conversionsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ value: total }] = await db.select({ value: count() }).from(conversionsTable).where(and(...conditions));

  res.json({
    items: items.map((c) => ({
      ...c,
      amount: parseFloat(String(c.amount)),
      offerTitle: c.offerTitle ?? "Unknown Offer",
    })),
    total,
    page,
    limit,
  });
});

router.get("/admin/analytics", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const period = (req.query.period as string) ?? "30d";
  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;

  const since = new Date();
  since.setDate(since.getDate() - days);

  const [totalRevResult] = await db
    .select({ total: sql`COALESCE(SUM(${conversionsTable.amount}), 0)` })
    .from(conversionsTable)
    .where(and(eq(conversionsTable.status, "completed"), sql`${conversionsTable.createdAt} >= ${since}`));

  const [totalUsersResult] = await db.select({ value: count() }).from(usersTable);
  const [totalConversionsResult] = await db.select({ value: count() }).from(conversionsTable).where(and(eq(conversionsTable.status, "completed"), sql`${conversionsTable.createdAt} >= ${since}`));
  const [totalWithdrawalsResult] = await db
    .select({ total: sql`COALESCE(SUM(${withdrawalsTable.amount}), 0)` })
    .from(withdrawalsTable)
    .where(and(eq(withdrawalsTable.status, "approved"), sql`${withdrawalsTable.createdAt} >= ${since}`));

  const dailyRevRows = await db
    .select({
      date: sql<string>`DATE(${conversionsTable.createdAt})::text`,
      revenue: sql<string>`COALESCE(SUM(${conversionsTable.amount}), 0)`,
      conversions: sql<number>`COUNT(*)`,
    })
    .from(conversionsTable)
    .where(and(eq(conversionsTable.status, "completed"), sql`${conversionsTable.createdAt} >= ${since}`))
    .groupBy(sql`DATE(${conversionsTable.createdAt})`);

  const dailyUserRows = await db
    .select({
      date: sql<string>`DATE(${usersTable.createdAt})::text`,
      newUsers: sql<number>`COUNT(*)`,
    })
    .from(usersTable)
    .where(sql`${usersTable.createdAt} >= ${since}`)
    .groupBy(sql`DATE(${usersTable.createdAt})`);

  const revByDate = new Map(dailyRevRows.map((r) => [r.date, { revenue: parseFloat(r.revenue), conversions: Number(r.conversions) }]));
  const usersByDate = new Map(dailyUserRows.map((r) => [r.date, Number(r.newUsers)]));

  const dailyStats = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const rev = revByDate.get(dateStr) ?? { revenue: 0, conversions: 0 };
    dailyStats.push({
      date: dateStr,
      revenue: rev.revenue,
      conversions: rev.conversions,
      newUsers: usersByDate.get(dateStr) ?? 0,
    });
  }

  res.json({
    period,
    totalRevenue: parseFloat(String(totalRevResult.total ?? 0)),
    totalUsers: totalUsersResult.value,
    totalConversions: totalConversionsResult.value,
    totalWithdrawals: parseFloat(String(totalWithdrawalsResult?.total ?? 0)),
    dailyStats,
  });
});

router.get("/admin/fraud", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;

  const items = await db
    .select({
      id: fraudEventsTable.id,
      userId: fraudEventsTable.userId,
      userEmail: usersTable.email,
      type: fraudEventsTable.type,
      severity: fraudEventsTable.severity,
      details: fraudEventsTable.details,
      resolved: fraudEventsTable.resolved,
      createdAt: fraudEventsTable.createdAt,
    })
    .from(fraudEventsTable)
    .leftJoin(usersTable, eq(fraudEventsTable.userId, usersTable.id))
    .orderBy(desc(fraudEventsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ value: total }] = await db.select({ value: count() }).from(fraudEventsTable);

  res.json({ items, total, page, limit });
});

router.get("/admin/logs", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;

  const items = await db
    .select({
      id: adminLogsTable.id,
      adminId: adminLogsTable.adminId,
      adminEmail: usersTable.email,
      action: adminLogsTable.action,
      targetId: adminLogsTable.targetId,
      targetType: adminLogsTable.targetType,
      details: adminLogsTable.details,
      createdAt: adminLogsTable.createdAt,
    })
    .from(adminLogsTable)
    .leftJoin(usersTable, eq(adminLogsTable.adminId, usersTable.id))
    .orderBy(desc(adminLogsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ value: total }] = await db.select({ value: count() }).from(adminLogsTable);

  res.json({ items, total, page, limit });
});

router.get("/admin/traffic", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;

  const daysParam = parseInt(String(req.query.days ?? "30"));
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;

  const since = new Date();
  since.setDate(since.getDate() - days);

  const [totalClicksResult] = await db
    .select({ value: count() })
    .from(offerClicksTable)
    .where(sql`${offerClicksTable.createdAt} >= ${since}`);

  const [startedResult] = await db
    .select({ value: count() })
    .from(offerClicksTable)
    .where(and(
      sql`${offerClicksTable.createdAt} >= ${since}`,
      eq(offerClicksTable.status, "started"),
    ));

  const [completedResult] = await db
    .select({ value: count() })
    .from(offerClicksTable)
    .where(and(
      sql`${offerClicksTable.createdAt} >= ${since}`,
      eq(offerClicksTable.status, "completed"),
    ));

  const [pendingResult] = await db
    .select({ value: count() })
    .from(conversionsTable)
    .where(and(
      sql`${conversionsTable.createdAt} >= ${since}`,
      eq(conversionsTable.status, "pending"),
    ));

  const dailyClickRows = await db
    .select({
      date: sql<string>`DATE(${offerClicksTable.createdAt})::text`,
      clicks: sql<number>`COUNT(*)`,
      started: sql<number>`SUM(CASE WHEN ${offerClicksTable.status} = 'started' THEN 1 ELSE 0 END)`,
      completed: sql<number>`SUM(CASE WHEN ${offerClicksTable.status} = 'completed' THEN 1 ELSE 0 END)`,
    })
    .from(offerClicksTable)
    .where(sql`${offerClicksTable.createdAt} >= ${since}`)
    .groupBy(sql`DATE(${offerClicksTable.createdAt})`);

  const byDate = new Map(dailyClickRows.map((r) => [r.date, {
    clicks: Number(r.clicks),
    started: Number(r.started),
    completed: Number(r.completed),
  }]));

  const dailyStats = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0]!;
    const d = byDate.get(dateStr) ?? { clicks: 0, started: 0, completed: 0 };
    const conversionRate = d.clicks > 0 ? ((d.completed / d.clicks) * 100).toFixed(1) : "0.0";
    dailyStats.push({ date: dateStr, ...d, conversionRate: parseFloat(conversionRate) });
  }

  const conversionRate = totalClicksResult.value > 0
    ? ((completedResult.value / totalClicksResult.value) * 100).toFixed(1)
    : "0.0";

  res.json({
    totalClicks: totalClicksResult.value,
    totalStarted: startedResult.value,
    totalCompleted: completedResult.value,
    totalPending: pendingResult.value,
    conversionRate: parseFloat(conversionRate),
    daily: dailyStats,
  });
});

// ── Offerwall Rates ──────────────────────────────────────────────────────────

const OFFERWALL_RATE_KEY = "offerwall_rates";
const DEFAULT_RATES: Record<string, number> = { flexwall: 100, adtowall: 100, playtime: 100, zadfly: 100 };

router.get("/admin/offerwall-rates", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;
  const [row] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, OFFERWALL_RATE_KEY));
  const rates = (row?.value ?? DEFAULT_RATES) as Record<string, number>;
  res.json(rates);
});

router.put("/admin/offerwall-rates", async (req: Request, res: Response) => {
  logger.info({ body: req.body }, "PUT /admin/offerwall-rates received");
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const incoming = req.body as Record<string, unknown>;
    const rates: Record<string, number> = {};
    for (const [k, v] of Object.entries(incoming)) {
      const n = Number(v);
      if (!isNaN(n) && n >= 0 && n <= 100) rates[k] = n;
    }

    logger.info({ rates }, "Saving offerwall rates");

    await db
      .insert(platformSettingsTable)
      .values({ key: OFFERWALL_RATE_KEY, value: rates })
      .onConflictDoUpdate({
        target: platformSettingsTable.key,
        set: { value: rates },
      });

    await db.insert(adminLogsTable).values({
      adminId: admin.id,
      action: "update_offerwall_rates",
      targetType: "platform_settings",
      details: rates,
    });

    logger.info({ rates }, "Offerwall rates saved successfully");
    res.json({ success: true, rates });
  } catch (err) {
    logger.error({ err }, "Failed to save offerwall rates");
    res.status(500).json({ error: "Failed to save rates" });
  }
});

// ── Offerwall Networks (dynamic) ─────────────────────────────────────────────

router.get("/admin/networks", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;
  const networks = await db.select().from(offerwallNetworksTable).orderBy(offerwallNetworksTable.sortOrder, offerwallNetworksTable.createdAt);
  res.json(networks);
});

router.post("/admin/networks", async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { key, name, logoData, accentColor, iframeUrlTemplate, apiKey, sortOrder } = req.body as Record<string, string>;

  if (!key || !name || !iframeUrlTemplate) {
    res.status(400).json({ error: "key, name, and iframeUrlTemplate are required" });
    return;
  }

  const slug = key.toLowerCase().replace(/[^a-z0-9_-]/g, "-");

  try {
    const [network] = await db.insert(offerwallNetworksTable).values({
      key: slug,
      name,
      logoData: logoData ?? null,
      accentColor: accentColor ?? "#6366f1",
      iframeUrlTemplate,
      apiKey: apiKey ?? null,
      sortOrder: sortOrder ? parseInt(sortOrder) : 0,
      isActive: true,
    }).returning();

    await db.insert(adminLogsTable).values({
      adminId: admin.id,
      action: "create_offerwall_network",
      targetId: String(network.id),
      targetType: "offerwall_network",
      details: { key: slug, name },
    });

    res.json(network);
  } catch (err: unknown) {
    const msg = (err as Error).message ?? "";
    if (msg.includes("unique")) {
      res.status(409).json({ error: `A network with key "${slug}" already exists` });
    } else {
      logger.error({ err }, "Failed to create offerwall network");
      res.status(500).json({ error: "Failed to create network" });
    }
  }
});

router.put("/admin/networks/:id", async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { name, logoData, accentColor, iframeUrlTemplate, apiKey, isActive, sortOrder } = req.body as Record<string, unknown>;

  const updates: Partial<typeof offerwallNetworksTable.$inferInsert> = {};
  if (name !== undefined) updates.name = String(name);
  if (logoData !== undefined) updates.logoData = logoData ? String(logoData) : null;
  if (accentColor !== undefined) updates.accentColor = String(accentColor);
  if (iframeUrlTemplate !== undefined) updates.iframeUrlTemplate = String(iframeUrlTemplate);
  if (apiKey !== undefined) updates.apiKey = apiKey ? String(apiKey) : null;
  if (isActive !== undefined) updates.isActive = Boolean(isActive);
  if (sortOrder !== undefined) updates.sortOrder = parseInt(String(sortOrder));

  const [updated] = await db.update(offerwallNetworksTable).set(updates).where(eq(offerwallNetworksTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Network not found" }); return; }
  res.json(updated);
});

router.delete("/admin/networks/:id", async (req: Request, res: Response) => {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [deleted] = await db.delete(offerwallNetworksTable).where(eq(offerwallNetworksTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Network not found" }); return; }

  await db.insert(adminLogsTable).values({
    adminId: admin.id,
    action: "delete_offerwall_network",
    targetId: String(id),
    targetType: "offerwall_network",
    details: { key: deleted.key, name: deleted.name },
  });

  res.json({ success: true });
});

function formatOffer(offer: typeof offersTable.$inferSelect) {
  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    category: offer.category,
    payout: parseFloat(String(offer.payout)),
    imageUrl: offer.imageUrl,
    offerUrl: offer.offerUrl,
    difficulty: offer.difficulty ?? "medium",
    estimatedTime: offer.estimatedTime,
    isActive: offer.isActive,
    createdAt: offer.createdAt,
  };
}

router.get("/admin/settings", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;
  res.json(getAllSettings());
});

router.put("/admin/settings", async (req: Request, res: Response) => {
  if (!(await requireAdmin(req, res))) return;
  const { key, value } = req.body as { key: string; value: string };
  if (!key || typeof value !== "string") {
    res.status(400).json({ error: "key and value required" });
    return;
  }
  try {
    await setCfg(key, value);
    logger.info({ key }, "Admin updated app setting");
    res.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update";
    logger.error({ err, key }, "Failed to update setting");
    res.status(400).json({ error: message });
  }
});

export default router;
