import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ status: "ok", db: "connected", timestamp: new Date().toISOString() });
  } catch (err) {
    logger.error({ err }, "Health check: DB connection failed");
    res.status(503).json({ status: "unhealthy", db: "disconnected", timestamp: new Date().toISOString() });
  }
});

export default router;
