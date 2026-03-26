import { Router, type IRouter, type Request, type Response } from "express";
import { createHmac } from "crypto";
import { db, userProfilesTable, notificationsTable, conversionsTable, platformSettingsTable, offerwallNetworksTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function p(raw: Record<string, string>, key: string): string | undefined {
  return raw[key] || raw[key.toUpperCase()] || raw[key.toLowerCase()] || undefined;
}

router.get("/offerwall/status", (_req: Request, res: Response) => {
  res.json({
    adswedmedia: !!process.env.ADSWEDMEDIA_API_KEY,
    flexwall: !!process.env.FLEXWALL_API_KEY,
    playtime: !!process.env.PLAYTIME_APP_ID,
    adtowall: !!process.env.ADTOWALL_WALL_ID,
    zadfly: !!process.env.ZADFLY_API_KEY,
    offery: !!process.env.OFFERY_APP_ID,
    pixylabs: !!process.env.PIXYLABS_APP_ID,
  });
});

router.get("/offerwall/zadfly-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const apiKey = process.env.ZADFLY_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Zadfly not configured" });
    return;
  }

  const userId = encodeURIComponent(req.user.id);
  const url = `https://zadfly.com/offer/${apiKey}/${userId}`;
  res.json({ url });
});


router.get("/offerwall/adtowall-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const wallId = process.env.ADTOWALL_WALL_ID;
  if (!wallId) {
    res.status(503).json({ error: "AdTowall not configured" });
    return;
  }

  // Return our server-side proxy URL — it serves AdToWall's page with Livewire
  // error-reload behavior patched out (AdToWall's Livewire backend returns 500
  // on its update endpoint, which normally triggers a full page reload to the
  // error screen; the proxy suppresses that so users see the pre-rendered offers).
  const userId = encodeURIComponent(req.user.id);
  const baseUrl = process.env.PUBLIC_URL || "https://winwi.site";
  res.json({ url: `${baseUrl}/api/offerwall/adtowall-proxy?uid=${userId}` });
});

// Proxy route — fetches AdToWall's wall page server-side, patches Livewire's
// error handling so the 500 on /livewire/message/offerwall doesn't reload the
// page, and serves it from our domain so cookies work correctly.
router.get("/offerwall/adtowall-proxy", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).send("<h1>Unauthorized</h1>");
    return;
  }

  const wallId = process.env.ADTOWALL_WALL_ID;
  if (!wallId) {
    res.status(503).send("<h1>AdTowall not configured</h1>");
    return;
  }

  const userId = (req.query.uid as string) || encodeURIComponent(req.user.id);
  const wallUrl = wallId.startsWith("http://") || wallId.startsWith("https://")
    ? wallId.replace(/\/[^/]*$/, `/${userId}`)
    : `https://adtowall.com/${wallId}/${userId}`;

  try {
    const upstream = await fetch(wallUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (!upstream.ok && upstream.status !== 200) {
      res.status(502).send(`<h1>Offerwall unavailable (upstream ${upstream.status})</h1>`);
      return;
    }

    let html = await upstream.text();

    // Rewrite absolute-root-relative and protocol-relative URLs so that assets,
    // styles and scripts resolve correctly against adtowall.com.
    html = html.replace(/<head>/i, '<head>\n<base href="https://adtowall.com/">');

    // Patch injected before livewire.js — suppresses the automatic page-reload
    // that Livewire v2 triggers when its /livewire/message/* AJAX call returns
    // 500 or fails due to CORS (cross-origin when loaded via our proxy).
    const livewirePatch = `
<script>
(function () {
  "use strict";
  // Intercept XHR so that any Livewire AJAX failure does NOT reload the page.
  var _open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (typeof url === "string" && url.indexOf("livewire") !== -1) {
      this.__isLivewire = true;
    }
    return _open.apply(this, arguments);
  };

  var _send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    if (this.__isLivewire) {
      var self = this;
      // After the real request completes (or errors), fake a no-op 200 so
      // Livewire's error handler never fires.
      this.addEventListener("readystatechange", function () {
        if (self.readyState === 4) {
          try {
            if (self.status === 0 || self.status >= 500) {
              // Redefine status to 200 so Livewire thinks it succeeded.
              Object.defineProperty(self, "status", { get: function () { return 200; }, configurable: true });
              Object.defineProperty(self, "responseText", {
                get: function () { return '{"effects":{"html":null,"dirty":[],"emits":[],"dispatches":[],"events":[],"path":null},"serverMemo":{}}'; },
                configurable: true,
              });
            }
          } catch (e) { /* ignore */ }
        }
      }, true);
    }
    return _send.apply(this, arguments);
  };

  // Also block location.reload() calls that happen within the first 8 seconds
  // (Livewire's default error handler calls reload()).
  var _startTime = Date.now();
  var _origReload = window.location.reload.bind(window.location);
  try {
    window.location.reload = function () {
      if (Date.now() - _startTime < 8000) {
        console.warn("[WinWi] Suppressed automatic reload (Livewire error)");
        return;
      }
      _origReload();
    };
  } catch (e) { /* some browsers protect location.reload */ }
})();
<\/script>`;

    // Inject patch just before the first <script> tag so it runs before Livewire.
    html = html.replace(/(<script[\s>])/i, livewirePatch + "\n$1");

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.send(html);
  } catch (err) {
    logger.error({ err }, "AdToWall proxy fetch failed");
    res.status(502).send("<h1>Failed to load offerwall. Please try again.</h1>");
  }
});

router.get("/offerwall/playtime-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const appId = process.env.PLAYTIME_APP_ID;
  if (!appId) {
    res.status(503).json({ error: "Playtime Ads not configured" });
    return;
  }

  const userId = encodeURIComponent(req.user.id);
  const url = `https://web.playtimeads.com/index.php?app_id=${appId}&user_id=${userId}`;
  res.json({ url });
});

router.get("/offerwall/flexwall-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const apiKey = process.env.FLEXWALL_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "FlexWall not configured" });
    return;
  }

  const userId = encodeURIComponent(req.user.id);
  const url = `https://flexwall.net/iframe?app_id=${apiKey}&user_id=${userId}`;
  res.json({ url });
});

// ── Offery URL ───────────────────────────────────────────────────────────────
router.get("/offerwall/offery-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const appId = process.env.OFFERY_APP_ID;
  if (!appId) {
    res.status(503).json({ error: "Offery not configured" });
    return;
  }

  // Offery USER_ID is varchar(32) — strip UUID dashes (UUID without dashes = exactly 32 chars)
  const userId = req.user.id.replace(/-/g, "");

  // Never cache — URL contains the API key which may change
  res.setHeader("Cache-Control", "no-store");

  // Offery URL format: https://offery.io/offerwall/{apiKey}/{userId}
  const url = `https://offery.io/offerwall/${appId}/${userId}`;
  res.json({ url });
});

// ── Pixylabs / Skylup – native feed offers ───────────────────────────────────
router.get("/offerwall/pixylabs-offers", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const apiKey = process.env.PIXYLABS_APP_ID;
  if (!apiKey) {
    res.status(503).json({ error: "Pixylabs not configured" });
    return;
  }

  const userId = encodeURIComponent(req.user.id);

  try {
    const feedUrl = `https://feed.skylup.swaarm-clients.com/feed/v1.2/ads?api_key=${apiKey}`;
    const response = await fetch(feedUrl, {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      logger.warn({ status: response.status }, "Skylup feed returned non-200");
      res.status(502).json({ error: "Failed to fetch offers from Pixylabs" });
      return;
    }

    const raw = await response.json() as unknown;

    // Skylup feed returns { ads: [...], publisher: {...} }
    const items: Array<Record<string, unknown>> = Array.isArray(raw)
      ? raw
      : ((raw as Record<string, unknown>)?.ads as Array<Record<string, unknown>>)
        ?? ((raw as Record<string, unknown>)?.data as Array<Record<string, unknown>>)
        ?? [];

    const offers = items.slice(0, 50).map((o) => {
      const clickUrl = String(o.click_url ?? o.url ?? o.offer_url ?? "");
      // Append sub1=userId for postback attribution
      const trackingUrl = clickUrl.includes("?")
        ? `${clickUrl}&sub1=${userId}`
        : `${clickUrl}?sub1=${userId}`;
      return {
        id: String(o.id ?? o.offer_id ?? Math.random()),
        name: String(o.name ?? o.title ?? o.offer_name ?? "Unknown Offer"),
        description: String(o.description ?? o.requirements ?? ""),
        payout: Number(o.payout ?? o.revenue ?? o.price ?? 0),
        category: String(o.category ?? o.vertical ?? ""),
        imageUrl: String(o.image_url ?? o.logo ?? o.icon ?? ""),
        clickUrl: trackingUrl,
        country: String(o.country ?? o.geo ?? ""),
        conversionType: String(o.conversion_type ?? o.type ?? "CPA"),
      };
    });

    res.json({ offers });
  } catch (err) {
    logger.error({ err }, "Pixylabs feed fetch error");
    res.status(500).json({ error: "Failed to load Pixylabs offers" });
  }
});

router.get("/postback/flexwall", async (req: Request, res: Response) => {
  const apiKey = process.env.FLEXWALL_API_KEY;

  const raw = req.query as Record<string, string>;
  const user_id = p(raw, "user_id");
  const payout = p(raw, "payout");
  const offer_name = p(raw, "offer_name");
  const TXID = p(raw, "TXID");
  const amount = p(raw, "amount");
  const user_ip = p(raw, "user_ip");

  if (!user_id || !TXID || !payout) {
    res.status(400).json({ success: false, message: "Missing required parameters" });
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["flexwall"] === "number" ? rates["flexwall"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, `fw_${TXID}`));

      if (existing) {
        return { duplicate: true };
      }

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) {
        return { notFound: true };
      }

      await tx.insert(conversionsTable).values({
        clickId: `fw_${TXID}`,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "flexwall", offer_name, amount, user_ip, TXID },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "a FlexWall offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: false, message: "Duplicate conversion" });
      return;
    }

    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    logger.info({ user_id, payoutAmount, TXID, offer_name }, "FlexWall conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, TXID }, "FlexWall postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
});

router.get("/postback/playtime", async (req: Request, res: Response) => {
  const appId = process.env.PLAYTIME_APP_ID;
  const secretKey = process.env.PLAYTIME_SECRET_KEY;

  const raw = req.query as Record<string, string>;

  logger.info({ query: req.query }, "Playtime postback raw input");

  // Playtime prefixes "TEST_" to IDs during callback testing — strip it
  const user_id = (p(raw, "user_id") ?? "").replace(/^TEST_/i, "");
  const offer_id = (p(raw, "offer_id") ?? "").replace(/^TEST_/i, "");
  const offer_name = p(raw, "offer_name");
  const payout = p(raw, "payout");
  const amount = p(raw, "amount");           // Pre-calculated virtual currency amount
  const signature = p(raw, "signature");
  const eventType = p(raw, "event");         // install, signup, complete_level_2, etc.
  const currency_name = p(raw, "currency_name");
  const callback_type = p(raw, "callback_type"); // 1=API, 2=Direct, 3=iFrame
  const clickIp = p(raw, "clickIp");
  const clickDatetime = p(raw, "clickDatetime");
  const conversionDatetime = p(raw, "conversionDatetime");
  const timeZone = p(raw, "timeZone");
  const gaid = p(raw, "gaid");
  const sub1 = p(raw, "sub1"); const sub2 = p(raw, "sub2"); const sub3 = p(raw, "sub3");

  if (!user_id || !offer_id) {
    res.status(400).json({ success: false, message: "Missing required parameters: user_id, offer_id" });
    return;
  }

  // Signature verification: SHA1(userId + offerId + event + appKey + secretKey)
  // Per Playtime docs sample code
  if (appId && secretKey) {
    if (!signature) {
      logger.warn({ user_id, offer_id }, "Playtime postback missing signature — rejecting");
      res.status(403).json({ success: false, message: "Missing signature" });
      return;
    }
    const { createHash } = await import("crypto");
    const payload = `${user_id}${offer_id}${eventType ?? ""}${appId}${secretKey}`;
    const expected = createHash("sha1").update(payload).digest("hex");
    if (signature !== expected) {
      logger.warn({ user_id, offer_id, signature, expected }, "Playtime postback signature invalid — rejecting");
      res.status(403).json({ success: false, message: "Invalid signature" });
      return;
    }
    logger.info({ user_id, offer_id }, "Playtime postback signature verified");
  }

  // payout is USD amount; amount is pre-calculated virtual currency — use payout
  const rawPayout = parseFloat(payout ?? "0");
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["playtime"] === "number" ? rates["playtime"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  // Use event+offer+user as click ID so multiple events from same offer are tracked separately
  const clickId = `pt_${user_id}_${offer_id}_${eventType ?? "complete"}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: {
          source: "playtime",
          offer_id, offer_name, payout, amount, event: eventType,
          currency_name, callback_type, clickIp, clickDatetime,
          conversionDatetime, timeZone, gaid, sub1, sub2, sub3,
        },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "a Playtime offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: true, message: "Already processed" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    if ("banned" in result && result.banned) {
      res.json({ success: true, message: "Processed" });
      return;
    }

    logger.info({ user_id, payoutAmount, offer_id, event: eventType }, "Playtime conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, offer_id }, "Playtime postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
});


// AdToWall's official postback server IP — whitelist for security
const ADTOWALL_POSTBACK_IPS = new Set(["64.226.124.135"]);

const adtowallHandler = async (req: Request, res: Response) => {
  const raw = req.query as Record<string, string>;

  // IP whitelist check (allow local dev / forwarded IPs too)
  const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim()
    ?? req.socket.remoteAddress
    ?? "";
  const isLocal = clientIp === "127.0.0.1" || clientIp === "::1" || clientIp.startsWith("172.") || clientIp.startsWith("10.");
  if (!isLocal && !ADTOWALL_POSTBACK_IPS.has(clientIp)) {
    logger.warn({ clientIp }, "AdTowall postback rejected — IP not whitelisted");
    res.status(403).json({ success: false, message: "Forbidden" });
    return;
  }

  const user_id = p(raw, "user_id") ?? p(raw, "sub1") ?? p(raw, "sub3");
  const payout_usd = p(raw, "payout_usd") ?? p(raw, "revenue") ?? p(raw, "payout_amount") ?? p(raw, "payout");
  const transaction_id = p(raw, "transaction_id");
  const conversion_id = p(raw, "conversion_id");
  const offer_id = p(raw, "offer_id");
  const offer_name = p(raw, "offer_name") ?? p(raw, "event_name") ?? p(raw, "event");
  const geo = p(raw, "geo");
  const timestamp = p(raw, "timestamp");

  if (!user_id || !transaction_id || !payout_usd) {
    res.status(400).json({ success: false, message: "Missing required parameters: user_id, transaction_id, payout_usd" });
    return;
  }

  const rawPayout = parseFloat(payout_usd);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["adtowall"] === "number" ? rates["adtowall"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));
  const clickId = `atw_${transaction_id}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "adtowall", transaction_id, conversion_id, offer_id, offer_name, geo, timestamp },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "an AdTowall offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: false, message: "Duplicate conversion" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    if ("banned" in result && result.banned) {
      logger.warn({ user_id, transaction_id }, "AdTowall postback rejected — user is banned");
      res.json({ success: true, message: "Processed" });
      return;
    }

    logger.info({ user_id, payoutAmount, transaction_id, offer_name, geo }, "AdTowall conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, transaction_id }, "AdTowall postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
};

// Both /adtowall and /adtogame (legacy alias) share the same handler
router.get("/postback/adtowall", adtowallHandler);
router.get("/postback/adtogame", adtowallHandler);

router.get("/postback/zadfly", async (req: Request, res: Response) => {
  const raw = req.query as Record<string, string>;
  // Zadfly sends subid= as the user identifier; fall back to user_id= for manual/test calls
  const user_id = p(raw, "subid") ?? p(raw, "user_id") ?? p(raw, "sub_id");
  const payout = p(raw, "payout") ?? p(raw, "amount") ?? p(raw, "reward");
  // TXID may be absent in test postbacks — generate a fallback so they still process
  const txid = p(raw, "TXID") ?? p(raw, "txid") ?? p(raw, "transaction_id") ?? `zf_manual_${Date.now()}`;
  const offer_name = p(raw, "offer_name") ?? p(raw, "name");
  const offer_id = p(raw, "offer_id");
  const status = p(raw, "status");
  const user_ip = p(raw, "user_ip") ?? p(raw, "ip");
  const country = p(raw, "country") ?? p(raw, "geo");
  const device = p(raw, "device");

  if (!user_id || !payout) {
    res.status(400).json({ success: false, message: "Missing required parameters: subid, payout" });
    return;
  }

  // STATUS: "1" = credit, "2" = debit — only process credits
  if (status && status !== "1") {
    logger.info({ user_id, txid, status }, "Zadfly postback skipped — non-credit status");
    res.json({ success: true, message: "Ignored non-credit event" });
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["zadfly"] === "number" ? rates["zadfly"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  const clickId = `zf_${txid}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "zadfly", offer_name, offer_id, txid, user_ip, country, device },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "a Zadfly offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: false, message: "Duplicate conversion" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    logger.info({ user_id, payoutAmount, txid, offer_name, country }, "Zadfly conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, txid }, "Zadfly postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
});

// ── Pixylabs (Skylup/Swaarm) postback ───────────────────────────────────────
// Swaarm passes: sub1=user_id, payout=amount, click_id=transaction, offer_id, offer_name
router.get("/postback/pixylabs", async (req: Request, res: Response) => {
  const raw = req.query as Record<string, string>;

  const user_id = p(raw, "user_id") ?? p(raw, "sub1");
  const payout = p(raw, "payout_usd") ?? p(raw, "payout") ?? p(raw, "amount");
  const transaction_id = p(raw, "click_id") ?? p(raw, "transaction_id") ?? p(raw, "txid");
  const offer_id = p(raw, "offer_id");
  const offer_name = p(raw, "offer_name");

  if (!user_id || !transaction_id || !payout) {
    res.status(400).json({ success: false, message: "Missing required parameters: user_id, payout_usd, click_id" });
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["pixylabs"] === "number" ? rates["pixylabs"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  const clickId = `pxy_${transaction_id}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "pixylabs", transaction_id, offer_id, offer_name },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "a Pixylabs offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: false, message: "Duplicate conversion" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    if ("banned" in result && result.banned) {
      res.json({ success: true, message: "Processed" });
      return;
    }

    logger.info({ user_id, payoutAmount, transaction_id, offer_name }, "Pixylabs conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, transaction_id }, "Pixylabs postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
});

// ── Offery postback ──────────────────────────────────────────────────────────
// Offery sends POST with: subId, transId, payout, status (1=valid, 2=chargeback),
// offer_id, offer_name, offer_type, reward, country, userIp, debug, signature
const offeryHandler = async (req: Request, res: Response) => {
  // Merge query params and body (handle both GET tests and real POST calls)
  const raw = { ...req.query, ...req.body } as Record<string, string>;

  logger.info({ method: req.method, query: req.query, body: req.body }, "Offery postback raw input");

  // Exact parameter names from Offery S2S Postback docs
  // Offery sends back the subId we passed (UUID without dashes = 32 chars) — restore dashes for DB lookup
  const rawSubId = p(raw, "subId") ?? "";
  const user_id = rawSubId.length === 32 && !rawSubId.includes("-")
    ? `${rawSubId.slice(0,8)}-${rawSubId.slice(8,12)}-${rawSubId.slice(12,16)}-${rawSubId.slice(16,20)}-${rawSubId.slice(20)}`
    : rawSubId;
  const transaction_id = p(raw, "transId");
  const payout = p(raw, "payout");
  const reward = p(raw, "reward");           // Pre-calculated virtual currency amount
  const reward_name = p(raw, "reward_name"); // e.g. "Points"
  const reward_value = p(raw, "reward_value"); // Exchange rate (e.g. 1000)
  const offer_id = p(raw, "offer_id");
  const offer_name = p(raw, "offer_name");
  const offer_type = p(raw, "offer_type");   // ptc, offer, task, shortlink
  const status = p(raw, "status");
  const debug = p(raw, "debug");
  const country = p(raw, "country");
  const userIp = p(raw, "userIp");
  const signature = p(raw, "signature");

  // debug=1 means test call — acknowledge immediately without requiring real user
  if (debug === "1") {
    logger.info({ user_id, transaction_id, payout }, "Offery postback: test/debug call acknowledged");
    res.json({ success: true, message: "Test acknowledged" });
    return;
  }

  // status=2 means chargeback — acknowledge without crediting
  if (status === "2") {
    logger.info({ user_id, transaction_id }, "Offery postback: chargeback, skipping credit");
    res.json({ success: true, message: "Chargeback noted" });
    return;
  }

  if (!user_id || !payout) {
    logger.warn({ raw, user_id, payout }, "Offery postback: missing required parameters");
    res.status(400).json({ success: false, message: "Missing required parameters: subId, payout" });
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["offery"] === "number" ? rates["offery"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  const clickId = `ofy_${transaction_id ?? `${user_id}_${Date.now()}`}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "offery", transaction_id, offer_id, offer_name, offer_type, reward, reward_name, reward_value, country, userIp, signature },
      }).onConflictDoNothing();

      await tx
        .update(userProfilesTable)
        .set({
          balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
          totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
        })
        .where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "an Offery offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: true, message: "Already processed" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    if ("banned" in result && result.banned) {
      res.json({ success: true, message: "Processed" });
      return;
    }

    logger.info({ user_id, payoutAmount, transaction_id, offer_name, country }, "Offery conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, transaction_id }, "Offery postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
};

router.get("/postback/offery", offeryHandler);
router.post("/postback/offery", offeryHandler);

// ── Adswedmedia URL ───────────────────────────────────────────────────────────
// URL format: https://adswedmedia.com/offer/{publicKey}/{userId}
router.get("/offerwall/adswedmedia-url", (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const publicKey = process.env.ADSWEDMEDIA_API_KEY;
  if (!publicKey) {
    res.status(503).json({ error: "Adswedmedia not configured" });
    return;
  }
  const userId = encodeURIComponent((req.user as { id: string }).id);
  const url = `https://adswedmedia.com/offer/${publicKey}/${userId}`;
  res.json({ url });
});

// ── Adswedmedia postback ──────────────────────────────────────────────────────
// Adswedmedia sends HTTP GET with: subId, transId, payout, status (1=credit, 2=chargeback),
// reward, round_reward, offer_id, offer_name, country, userIp, uuid, signature
// Must respond with plain text "OK" (success) or "DUP" (duplicate)
const adswedmediaHandler = async (req: Request, res: Response) => {
  const raw = { ...req.query, ...req.body } as Record<string, string>;
  logger.info({ method: req.method, query: req.query, body: req.body }, "Adswedmedia postback raw input");

  const user_id = p(raw, "subId") ?? p(raw, "sub_id") ?? p(raw, "user_id");
  const payout = p(raw, "payout") ?? p(raw, "amount");
  const transaction_id = p(raw, "transId") ?? p(raw, "trans_id") ?? p(raw, "transaction_id") ?? p(raw, "uuid");
  const offer_name = p(raw, "offer_name");
  const offer_id = p(raw, "offer_id");
  const status = p(raw, "status");
  const country = p(raw, "country");
  const userIp = p(raw, "userIp") ?? p(raw, "user_ip");

  // status=2 means chargeback — acknowledge without crediting
  if (status === "2") {
    logger.info({ user_id, transaction_id }, "Adswedmedia postback: chargeback");
    res.type("text").send("OK");
    return;
  }

  if (!user_id || !payout) {
    logger.warn({ raw }, "Adswedmedia postback: missing required parameters");
    res.status(400).type("text").send("ERROR: missing subId or payout");
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).type("text").send("ERROR: invalid payout");
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates["adswedmedia"] === "number" ? rates["adswedmedia"] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));
  const clickId = `asw_${transaction_id ?? `${user_id}_${Date.now()}`}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));
      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));
      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: "adswedmedia", transaction_id, offer_id, offer_name, country, userIp },
      }).onConflictDoNothing();

      await tx.update(userProfilesTable).set({
        balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
        totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
      }).where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from "${offer_name ?? "an Adswedmedia offer"}"`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      logger.info({ clickId }, "Adswedmedia duplicate conversion");
      res.type("text").send("DUP");
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).type("text").send("ERROR: user not found");
      return;
    }
    if ("banned" in result && result.banned) {
      res.type("text").send("OK");
      return;
    }

    logger.info({ user_id, payoutAmount, transaction_id, offer_name }, "Adswedmedia conversion credited");
    res.type("text").send("OK");
  } catch (err) {
    logger.error({ err, user_id, transaction_id }, "Adswedmedia postback error");
    res.status(500).type("text").send("ERROR: internal error");
  }
};

router.get("/postback/adswedmedia", adswedmediaHandler);
router.post("/postback/adswedmedia", adswedmediaHandler);

// ── Dynamic / custom networks ────────────────────────────────────────────────

router.get("/offerwall/networks", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const networks = await db
    .select({
      id: offerwallNetworksTable.id,
      key: offerwallNetworksTable.key,
      name: offerwallNetworksTable.name,
      logoData: offerwallNetworksTable.logoData,
      accentColor: offerwallNetworksTable.accentColor,
      isActive: offerwallNetworksTable.isActive,
    })
    .from(offerwallNetworksTable)
    .where(eq(offerwallNetworksTable.isActive, true))
    .orderBy(offerwallNetworksTable.sortOrder, offerwallNetworksTable.createdAt);
  res.json(networks);
});

router.get("/offerwall/custom/:key/url", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { key } = req.params;
  const [network] = await db
    .select()
    .from(offerwallNetworksTable)
    .where(eq(offerwallNetworksTable.key, key));

  if (!network || !network.isActive) {
    res.status(404).json({ error: "Network not found" });
    return;
  }

  const userId = encodeURIComponent(req.user.id);
  const url = network.iframeUrlTemplate
    .replace(/\{userId\}/gi, userId)
    .replace(/\{apiKey\}/gi, network.apiKey ?? "")
    .replace(/\{user_id\}/gi, userId);

  res.json({ url });
});

router.get("/postback/custom/:key", async (req: Request, res: Response) => {
  const { key } = req.params;
  const raw = req.query as Record<string, string>;

  const user_id = p(raw, "user_id");
  const payout = p(raw, "payout");
  const txid = p(raw, "txid") || p(raw, "TXID") || p(raw, "transaction_id");

  if (!user_id || !txid || !payout) {
    res.status(400).json({ success: false, message: "Missing required parameters: user_id, payout, txid" });
    return;
  }

  const [network] = await db
    .select()
    .from(offerwallNetworksTable)
    .where(eq(offerwallNetworksTable.key, key));

  if (!network) {
    res.status(404).json({ success: false, message: "Network not found" });
    return;
  }

  const rawPayout = parseFloat(payout);
  if (isNaN(rawPayout) || rawPayout <= 0) {
    res.status(400).json({ success: false, message: "Invalid payout amount" });
    return;
  }

  const [rateRow] = await db
    .select()
    .from(platformSettingsTable)
    .where(eq(platformSettingsTable.key, "offerwall_rates"));
  const rates = (rateRow?.value ?? {}) as Record<string, number>;
  const rate = typeof rates[key] === "number" ? rates[key] : 100;
  const payoutAmount = parseFloat((rawPayout * rate / 100).toFixed(4));

  const clickId = `custom_${key}_${txid}`;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: conversionsTable.id })
        .from(conversionsTable)
        .where(eq(conversionsTable.clickId, clickId));

      if (existing) return { duplicate: true };

      const [profile] = await tx
        .select({ userId: userProfilesTable.userId, status: userProfilesTable.status })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, user_id));

      if (!profile) return { notFound: true };
      if (profile.status === "banned") return { banned: true };

      await tx.insert(conversionsTable).values({
        clickId,
        userId: user_id,
        offerId: null,
        amount: String(payoutAmount),
        status: "completed",
        postbackData: { source: key, txid, payout, user_id },
      }).onConflictDoNothing();

      await tx.update(userProfilesTable).set({
        balance: sql`${userProfilesTable.balance} + ${payoutAmount}`,
        totalEarned: sql`${userProfilesTable.totalEarned} + ${payoutAmount}`,
      }).where(eq(userProfilesTable.userId, user_id));

      await tx.insert(notificationsTable).values({
        userId: user_id,
        title: "Offer Completed!",
        message: `You earned $${payoutAmount.toFixed(2)} from a ${network.name} offer`,
        type: "success",
      });

      return { success: true, payoutAmount };
    });

    if ("duplicate" in result && result.duplicate) {
      res.json({ success: false, message: "Duplicate conversion" });
      return;
    }
    if ("notFound" in result && result.notFound) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    if ("banned" in result && result.banned) {
      logger.warn({ user_id, key }, "Postback rejected — user is banned");
      res.json({ success: true, message: "Processed" });
      return;
    }

    logger.info({ user_id, payoutAmount, txid, key }, "Custom network conversion credited");
    res.json({ success: true, message: "Conversion credited" });
  } catch (err) {
    logger.error({ err, user_id, txid, key }, "Custom network postback error");
    res.status(500).json({ success: false, message: "Internal error" });
  }
});


export default router;
