import { Router, type IRouter, type Request, type Response } from "express";
import { db, offersTable } from "@workspace/db";
import { eq, and, count, ilike } from "drizzle-orm";

const router: IRouter = Router();

router.get("/offers", async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "20"))));
  const offset = (page - 1) * limit;
  const category = req.query.category as string | undefined;

  const conditions = [eq(offersTable.isActive, true)];
  if (category) {
    conditions.push(eq(offersTable.category, category));
  }

  const items = await db
    .select()
    .from(offersTable)
    .where(and(...conditions))
    .limit(limit)
    .offset(offset);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(offersTable)
    .where(and(...conditions));

  res.json({
    items: items.map(formatOffer),
    total,
    page,
    limit,
  });
});

router.get("/offers/:offerId", async (req: Request, res: Response) => {
  const offerId = parseInt(String(req.params.offerId));
  if (isNaN(offerId)) {
    res.status(400).json({ error: "Invalid offer ID" });
    return;
  }

  const [offer] = await db
    .select()
    .from(offersTable)
    .where(eq(offersTable.id, offerId));

  if (!offer) {
    res.status(404).json({ error: "Offer not found" });
    return;
  }

  res.json(formatOffer(offer));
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

export default router;
