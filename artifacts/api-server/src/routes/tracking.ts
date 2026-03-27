import { Router, type IRouter, type Request, type Response } from "express";
import { db, offersTable, offerClicksTable, conversionsTable, userProfilesTable, notificationsTable, fraudEventsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import crypto from "crypto";
import { logger } from "../lib/logger";
import { cfg } from "../lib/config.js";

const router: IRouter = Router();

function extractIp(req: Request): string {
  return (req.headers["x-forwarded-for"] as string)?.split(",")[0].trim() || req.ip || "unknown";
}

function buildFingerprint(userAgent: string, ipAddress: string): string {
  return crypto
    .createHash("sha256")
    .update(`${userAgent}${ipAddress}`)
    .digest("hex")
    .slice(0, 64);
}

function isPrivateIp(ip: string): boolean {
  if (ip === "::1") return true;
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4) return false;
  const [a, b] = octets as [number, number, number, number];
  return (
    a === 10 ||
    a === 127 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 169 && b === 254)
  );
}

router.post("/offers/:offerId/click", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const offerId = parseInt(String(req.params.offerId));
  if (isNaN(offerId)) {
    res.status(400).json({ error: "Invalid offer ID" });
    return;
  }

  const [offer] = await db
    .select()
    .from(offersTable)
    .where(and(eq(offersTable.id, offerId), eq(offersTable.isActive, true)));

  if (!offer) {
    res.status(404).json({ error: "Offer not found" });
    return;
  }

  const userId = req.user.id;
  const ipAddress = extractIp(req);
  const userAgent = req.headers["user-agent"] ?? "";
  const deviceFingerprint = buildFingerprint(userAgent, ipAddress);
  const clickId = crypto.randomBytes(16).toString("hex");

  await db.insert(offerClicksTable).values({
    clickId,
    userId,
    offerId,
    ipAddress,
    userAgent,
    deviceFingerprint,
    status: "clicked",
  });

  await db
    .update(offersTable)
    .set({ totalClicks: sql`${offersTable.totalClicks} + 1` })
    .where(eq(offersTable.id, offerId));

  await db
    .update(userProfilesTable)
    .set({ lastIp: ipAddress, deviceFingerprint })
    .where(eq(userProfilesTable.userId, userId));

  await checkFraudSignals(userId, ipAddress, deviceFingerprint);

  const offerUrl = new URL(offer.offerUrl);
  offerUrl.searchParams.set("click_id", clickId);
  offerUrl.searchParams.set("subid", clickId);

  res.json({ clickId, trackingUrl: offerUrl.toString() });
});

router.post("/offers/:offerId/click/:clickId/started", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = req.user.id;
  const clickId = String(req.params.clickId);

  const [click] = await db
    .select()
    .from(offerClicksTable)
    .where(and(eq(offerClicksTable.clickId, clickId), eq(offerClicksTable.userId, userId)));

  if (!click) {
    res.status(404).json({ error: "Click not found" });
    return;
  }

  if (click.status !== "clicked") {
    res.json({ success: true, status: click.status, message: "Already advanced" });
    return;
  }

  await db
    .update(offerClicksTable)
    .set({ status: "started" })
    .where(eq(offerClicksTable.clickId, clickId));

  const [conversion] = await db.insert(conversionsTable).values({
    clickId,
    userId: click.userId,
    offerId: click.offerId,
    amount: "0",
    status: "pending",
    postbackData: {},
  }).onConflictDoNothing().returning();

  res.json({ clickId, conversionId: conversion?.id ?? null, status: "started" });
});

router.get("/track/postback", async (req: Request, res: Response) => {
  const secret = cfg("POSTBACK_SECRET");
  const isDev = process.env.NODE_ENV !== "production";
  if (secret) {
    const provided = req.query.secret;
    if (provided !== secret) {
      res.status(403).json({ success: false, message: "Invalid postback secret" });
      return;
    }
  } else if (!isDev) {
    res.status(403).json({ success: false, message: "Postback secret not configured" });
    return;
  }

  const { click_id, status } = req.query;

  if (!click_id || typeof click_id !== "string") {
    res.status(400).json({ success: false, message: "Missing click_id" });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const [click] = await tx
      .select()
      .from(offerClicksTable)
      .where(eq(offerClicksTable.clickId, click_id))
      .for("update");

    if (!click) return { notFound: true } as const;

    const terminalStatuses = ["completed", "rejected"];
    if (terminalStatuses.includes(click.status)) {
      return { alreadyFinalized: true } as const;
    }

    const conversionStatus = status === "rejected" ? "rejected" : "completed";
    const [offer] = await tx.select().from(offersTable).where(eq(offersTable.id, click.offerId));
    const payoutAmount = parseFloat(String(offer?.payout ?? "0"));

    await tx
      .update(offerClicksTable)
      .set({ status: conversionStatus })
      .where(eq(offerClicksTable.clickId, click_id));

    const [existingConversion] = await tx
      .select({ id: conversionsTable.id })
      .from(conversionsTable)
      .where(eq(conversionsTable.clickId, click_id));

    if (existingConversion) {
      await tx
        .update(conversionsTable)
        .set({
          status: conversionStatus,
          amount: conversionStatus === "completed" ? String(payoutAmount) : "0",
          postbackData: req.query as Record<string, unknown>,
        })
        .where(eq(conversionsTable.clickId, click_id));
    } else {
      await tx.insert(conversionsTable).values({
        clickId: click_id,
        userId: click.userId,
        offerId: click.offerId,
        amount: conversionStatus === "completed" ? String(payoutAmount) : "0",
        status: conversionStatus,
        postbackData: req.query as Record<string, unknown>,
      });
    }

    if (conversionStatus === "completed") {
      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, click.userId));

      await tx.insert(userProfilesTable)
        .values({ userId: click.userId, balance: String(payoutAmount), totalEarned: String(payoutAmount) })
        .onConflictDoNothing();

      await tx
        .update(offersTable)
        .set({ totalConversions: sql`${offersTable.totalConversions} + 1`, totalClicks: sql`${offersTable.totalClicks} + 1` })
        .where(eq(offersTable.id, click.offerId));
    }

    return { conversionStatus, payoutAmount, click, offer };
  });

  if ("notFound" in result && result.notFound) {
    res.status(404).json({ success: false, message: "Click not found" });
    return;
  }

  if ("alreadyFinalized" in result && result.alreadyFinalized) {
    res.json({ success: false, message: "Conversion already finalized" });
    return;
  }

  const { conversionStatus, payoutAmount, click, offer } = result as { conversionStatus: string; payoutAmount: number; click: typeof offerClicksTable.$inferSelect; offer: typeof offersTable.$inferSelect | undefined };

  if (conversionStatus === "completed") {

    await db.insert(notificationsTable).values({
      userId: click.userId,
      title: "Offer Completed!",
      message: `You earned $${payoutAmount.toFixed(2)} from completing "${offer?.title ?? "an offer"}"`,
      type: "success",
    });
  }

  res.json({ success: true, message: `Conversion ${conversionStatus}` });
});

async function checkFraudSignals(
  userId: string,
  ipAddress: string,
  deviceFingerprint: string,
) {
  try {
    const existingDeviceUsers = await db
      .select({ userId: offerClicksTable.userId })
      .from(offerClicksTable)
      .where(eq(offerClicksTable.deviceFingerprint, deviceFingerprint));

    const uniqueUsers = new Set(existingDeviceUsers.map((c) => c.userId));
    uniqueUsers.delete(userId);

    if (uniqueUsers.size > 0) {
      await db.insert(fraudEventsTable).values({
        userId,
        type: "multiple_accounts",
        severity: "high",
        details: `Device fingerprint shared with ${uniqueUsers.size} other account(s)`,
        ipAddress,
      });
      await db
        .update(userProfilesTable)
        .set({ riskScore: sql`LEAST(${userProfilesTable.riskScore} + 25, 100)` })
        .where(eq(userProfilesTable.userId, userId));
    }

    if (isPrivateIp(ipAddress)) {
      await db.insert(fraudEventsTable).values({
        userId,
        type: "vpn_detected",
        severity: "medium",
        details: `Potential VPN/proxy/localhost detected from IP: ${ipAddress}`,
        ipAddress,
      });
      await db
        .update(userProfilesTable)
        .set({ riskScore: sql`LEAST(${userProfilesTable.riskScore} + 10, 100)` })
        .where(eq(userProfilesTable.userId, userId));
    }

    const [profile] = await db
      .select({ riskScore: userProfilesTable.riskScore })
      .from(userProfilesTable)
      .where(eq(userProfilesTable.userId, userId));

    if ((profile?.riskScore ?? 0) >= 75) {
      await db
        .update(userProfilesTable)
        .set({ status: "warned" })
        .where(and(eq(userProfilesTable.userId, userId), eq(userProfilesTable.status, "active")));
    }
  } catch (err) {
    if (err instanceof Error) {
      logger.error({ error: err.message, userId }, "Fraud check failed");
    }
  }
}

router.post("/track/fingerprint", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  const ipAddress = extractIp(req);
  const userAgent = req.headers["user-agent"] || "";
  const { clientFingerprint } = req.body as { clientFingerprint?: string };

  const serverFingerprint = buildFingerprint(userAgent, ipAddress);
  const combinedFingerprint = clientFingerprint
    ? crypto.createHash("sha256").update(`${serverFingerprint}${clientFingerprint}`).digest("hex").slice(0, 64)
    : serverFingerprint;

  const [existing] = await db
    .select({ deviceFingerprint: userProfilesTable.deviceFingerprint, riskScore: userProfilesTable.riskScore })
    .from(userProfilesTable)
    .where(eq(userProfilesTable.userId, userId));

  const previousFingerprint = existing?.deviceFingerprint;
  const fingerprintChanged = previousFingerprint && previousFingerprint !== combinedFingerprint;

  await db
    .update(userProfilesTable)
    .set({ deviceFingerprint: combinedFingerprint, lastIp: ipAddress })
    .where(eq(userProfilesTable.userId, userId));

  if (fingerprintChanged) {
    await db.insert(fraudEventsTable).values({
      userId,
      type: "fingerprint_mismatch",
      severity: "low",
      details: `Device fingerprint changed`,
      ipAddress,
    });
    await db
      .update(userProfilesTable)
      .set({ riskScore: sql`LEAST(${userProfilesTable.riskScore} + 10, 100)` })
      .where(eq(userProfilesTable.userId, userId));
  }

  res.json({
    fingerprint: combinedFingerprint,
    ipAddress,
    riskScore: existing?.riskScore ?? 0,
    fingerprintChanged: fingerprintChanged ?? false,
  });
});

export default router;
