import { Router, type IRouter, type Request, type Response } from "express";
import { db, contactMessagesTable, userProfilesTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";

const router: IRouter = Router();

// POST /api/contact — public, save a message
router.post("/contact", async (req: Request, res: Response) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    res.status(400).json({ error: "name, email and message are required" });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }
  if (message.length > 2000) {
    res.status(400).json({ error: "Message too long (max 2000 chars)" });
    return;
  }
  await db.insert(contactMessagesTable).values({
    name: String(name).slice(0, 255),
    email: String(email).slice(0, 255).toLowerCase(),
    message: String(message),
  });
  res.json({ success: true });
});

// GET /api/admin/messages — admin only, paginated
router.get("/admin/messages", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, req.user.id));
  if (!profile?.isAdmin) { res.status(403).json({ error: "Forbidden" }); return; }

  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"))));
  const offset = (page - 1) * limit;

  const [messages, [{ value: total }]] = await Promise.all([
    db.select().from(contactMessagesTable).orderBy(desc(contactMessagesTable.createdAt)).limit(limit).offset(offset),
    db.select({ value: count() }).from(contactMessagesTable),
  ]);
  res.json({ items: messages, total, page, limit });
});

// PATCH /api/admin/messages/:id/read — mark as read
router.patch("/admin/messages/:id/read", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, req.user.id));
  if (!profile?.isAdmin) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.update(contactMessagesTable).set({ isRead: true }).where(eq(contactMessagesTable.id, id));
  res.json({ success: true });
});

// DELETE /api/admin/messages/:id — delete message
router.delete("/admin/messages/:id", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [profile] = await db.select().from(userProfilesTable).where(eq(userProfilesTable.userId, req.user.id));
  if (!profile?.isAdmin) { res.status(403).json({ error: "Forbidden" }); return; }

  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(contactMessagesTable).where(eq(contactMessagesTable.id, id));
  res.json({ success: true });
});

export default router;
