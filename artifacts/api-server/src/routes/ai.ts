import { Router, type Request, type Response } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { logger } from "../lib/logger.js";
import { db } from "@workspace/db";
import {
  userProfilesTable,
  conversionsTable,
  withdrawalsTable,
  offerClicksTable,
} from "@workspace/db/schema";
import { eq, desc, and, gte } from "drizzle-orm";

const router = Router();

// ─── Static Platform Knowledge ────────────────────────────────────────────────
const PLATFORM_KNOWLEDGE = `
## Platform: WinWi (winwi.site)
A CPA rewards platform where users complete offers (app installs, surveys, games, sign-ups) to earn real USD. Balance is withdrawable via Binance, CWallet, USDT TRC20/BEP20, PayPal, or Visa Gift Card. Exchange rate: $1 = 1,000 points.

## Available Offerwalls & Best Use Cases
1. **AdToWall** — Largest variety. Global. Games, surveys, app installs. Works in most countries.
2. **Offery** — High-paying surveys & app trials. TIER 1 only: US, UK, Canada, Australia. Best payout per survey.
3. **Adswedmedia** — Premium brand campaigns, download offers. Works globally. Reliable credits.
4. **Playtime** — Play mobile games for rewards. Mobile only. Works worldwide. Best for beginners and low-inventory countries.
5. **Zadfly** — Survey-heavy. Best for Europe (DE/FR/NL/SE) and North America.
6. **Pixylabs** — Creative offers and brand campaigns. Wide country coverage.
7. **FlexWall** — High-payout offers. Best for experienced earners in TIER 1 countries.

## Country Strategy
- **US/UK/CA/AU**: All walls active. Offery + Zadfly = highest survey rates. AdToWall for variety.
- **Germany/France/NL/Sweden**: Zadfly, Adswedmedia, AdToWall. Offery limited.
- **Brazil/Mexico/LatAm**: Playtime (best), AdToWall. Survey inventory is low.
- **Philippines/Indonesia/Vietnam/Malaysia**: Playtime is king. AdToWall available. Surveys very limited.
- **Middle East (SA/AE/EG)**: AdToWall, Playtime. Some walls restricted.
- **Africa**: Playtime most accessible. AdToWall sometimes available.

## Critical Offer Completion Rules (never skip these)
- Read ALL task requirements word for word before starting
- Offers must be completed on a clean residential IP — NO VPN, NO proxy, NO data center IP
- Game offers: install fresh (uninstall first if already installed), reach required level on SAME device
- Survey offers: answer honestly, match your real demographic profile, don't rush
- App install offers: stay in the app for the required time (check requirements)
- Don't switch networks (mobile data ↔ WiFi) mid-offer — can break tracking
- Allow 24-48h for credits to appear before reporting missing rewards
- Screenshot the completion screen as proof whenever possible

## Troubleshooting: Why Offers Don't Credit
Most common causes (in order of frequency):
1. VPN or proxy was active during the offer — offerwalls detect and deny
2. Requirements not fully met (e.g., "reach level 15" means exactly level 15)
3. App was previously installed — needs fresh install for most offers
4. Network switched during completion (WiFi to mobile data)
5. Offer already completed by this user before (one per user rule)
6. Incognito mode or ad blocker interfered with tracking pixels
7. Postback delay — legitimate credits can take up to 72h for some networks

## Withdrawal Info
- Minimum: Binance/CWallet $0.10 | USDT TRC20 $1 | USDT BEP20 $5 | PayPal $20 | Visa Gift Card $1
- Processing time: 1-48 hours after admin approval
- Withdrawals are manually reviewed for fraud before approval

## What I Help With
- Choosing the best offers/offerwalls for your specific country and device
- Troubleshooting missing or denied rewards
- Understanding offer requirements
- IP quality check and VPN warnings
- Earnings strategy and maximize advice
- Withdrawal guidance
`;

// ─── Model Router ─────────────────────────────────────────────────────────────
type ModelChoice = "gemini";

function chooseModel(_context: { isSimple: boolean; hasUserData: boolean }): ModelChoice {
  return "gemini";
}

// ─── Context Fetcher ─────────────────────────────────────────────────────────
async function fetchUserContext(userId: string) {
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [profile, recentConversions, recentClicks, pendingWithdrawals] = await Promise.all([
    db.select({
      balance: userProfilesTable.balance,
      totalEarned: userProfilesTable.totalEarned,
      status: userProfilesTable.status,
    })
      .from(userProfilesTable)
      .where(eq(userProfilesTable.userId, userId))
      .limit(1),

    db.select({
      amount: conversionsTable.amount,
      status: conversionsTable.status,
      postbackData: conversionsTable.postbackData,
      createdAt: conversionsTable.createdAt,
    })
      .from(conversionsTable)
      .where(and(
        eq(conversionsTable.userId, userId),
        gte(conversionsTable.createdAt, since30d),
      ))
      .orderBy(desc(conversionsTable.createdAt))
      .limit(8),

    db.select({
      offerId: offerClicksTable.offerId,
      status: offerClicksTable.status,
      createdAt: offerClicksTable.createdAt,
    })
      .from(offerClicksTable)
      .where(and(
        eq(offerClicksTable.userId, userId),
        gte(offerClicksTable.createdAt, since30d),
      ))
      .orderBy(desc(offerClicksTable.createdAt))
      .limit(5),

    db.select({
      amount: withdrawalsTable.amount,
      method: withdrawalsTable.method,
      status: withdrawalsTable.status,
    })
      .from(withdrawalsTable)
      .where(and(
        eq(withdrawalsTable.userId, userId),
        eq(withdrawalsTable.status, "pending"),
      ))
      .limit(3),
  ]);

  return {
    profile: profile[0] ?? null,
    recentConversions,
    recentClicks,
    pendingWithdrawals,
  };
}

// ─── Build Context Block ───────────────────────────────────────────────────────
function buildContextBlock(opts: {
  userId: string;
  country: string;
  countryCode: string;
  city: string;
  isp: string;
  device: string;
  isMobile: boolean;
  isProxy: boolean;
  isHosting: boolean;
  riskScore: string;
  riskReason: string;
  profile: { balance: string; totalEarned: string; status: string } | null;
  recentConversions: Array<{ amount: string; status: string; postbackData: unknown; createdAt: Date }>;
  recentClicks: Array<{ offerId: number | null; status: string; createdAt: Date }>;
  pendingWithdrawals: Array<{ amount: string; method: string; status: string }>;
}): string {
  const lines: string[] = ["\n## [LIVE USER SESSION CONTEXT — use this to personalize every answer]"];

  lines.push(`- User ID: ${opts.userId}`);
  lines.push(`- Location: ${opts.city ? `${opts.city}, ` : ""}${opts.country} (${opts.countryCode || "?"})`);
  lines.push(`- ISP: ${opts.isp || "unknown"}`);
  lines.push(`- Device: ${opts.device} (${opts.isMobile ? "Mobile" : "Desktop/Laptop"})`);
  lines.push(`- IP Risk: ${opts.riskScore.toUpperCase()} — ${opts.riskReason}`);
  if (opts.isProxy || opts.isHosting) {
    lines.push(`  ⚠️ VPN/PROXY DETECTED — This user MUST disable their VPN before any offer. All recommendations should strongly warn about this first.`);
  }

  if (opts.profile) {
    const bal = parseFloat(opts.profile.balance);
    const total = parseFloat(opts.profile.totalEarned);
    lines.push(`- Balance: $${bal.toFixed(2)} (${Math.round(bal * 1000).toLocaleString()} pts)`);
    lines.push(`- Lifetime Earned: $${total.toFixed(2)}`);
    lines.push(`- Account Status: ${opts.profile.status}`);
  } else {
    lines.push(`- Balance: unknown`);
  }

  if (opts.recentConversions.length > 0) {
    lines.push(`- Recent Earnings (last 30 days):`);
    for (const c of opts.recentConversions.slice(0, 5)) {
      const pd = c.postbackData as Record<string, string> | null ?? {};
      const source = pd.source ?? "unknown";
      const offerName = pd.offer_name ?? pd.offerName ?? null;
      const label = offerName ? `"${offerName}" via ${source}` : `via ${source}`;
      const days = Math.round((Date.now() - new Date(c.createdAt).getTime()) / 86400000);
      lines.push(`  • $${parseFloat(c.amount).toFixed(2)} from ${label} (${days === 0 ? "today" : `${days}d ago`}) — ${c.status}`);
    }
  } else {
    lines.push(`- Recent Earnings: None in last 30 days (new or inactive user)`);
  }

  if (opts.recentClicks.length > 0) {
    lines.push(`- Recent Offer Clicks (last 30 days): ${opts.recentClicks.length} clicks`);
    const today = opts.recentClicks.filter(cl => Math.round((Date.now() - new Date(cl.createdAt).getTime()) / 86400000) === 0).length;
    if (today > 0) lines.push(`  • ${today} offer(s) clicked today`);
  }

  if (opts.pendingWithdrawals.length > 0) {
    lines.push(`- Pending Withdrawals:`);
    for (const w of opts.pendingWithdrawals) {
      lines.push(`  • $${parseFloat(w.amount).toFixed(2)} via ${w.method} — awaiting approval`);
    }
  }

  lines.push(`\nWhen answering, use this context to give SPECIFIC advice. Don't give generic answers — reference the user's actual country, device, balance, and recent activity.`);

  return lines.join("\n");
}

// ─── IP Lookup ────────────────────────────────────────────────────────────────
async function lookupIp(ip: string) {
  try {
    const apiRes = await fetch(
      `http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,isp,org,proxy,hosting,mobile`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!apiRes.ok) return null;
    const d = await apiRes.json() as Record<string, unknown>;
    const isProxy = d.proxy === true;
    const isHosting = d.hosting === true;
    const isMobile = d.mobile === true;
    let riskScore = "low";
    let riskReason = isMobile ? "Mobile residential IP — great for offers" : "Clean residential IP — ideal for offers";
    if (isProxy || isHosting) {
      riskScore = "high";
      riskReason = isProxy ? "VPN or proxy detected — must disable before completing offers" : "Datacenter/server IP — offerwalls will block earnings";
    }
    return {
      country: (d.country as string) ?? "Unknown",
      countryCode: (d.countryCode as string) ?? "",
      city: (d.city as string) ?? "",
      isp: (d.isp as string) ?? "",
      isProxy, isHosting, isMobile, riskScore, riskReason,
    };
  } catch {
    return null;
  }
}

// ─── /api/ai/context ──────────────────────────────────────────────────────────
router.get("/ai/context", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const userId = (req.user as { id: string }).id;
  const rawIp = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");

  const [userCtx, ipData] = await Promise.all([
    fetchUserContext(userId).catch(() => null),
    lookupIp(rawIp),
  ]);

  res.json({
    balance: userCtx?.profile ? parseFloat(userCtx.profile.balance) : 0,
    totalEarned: userCtx?.profile ? parseFloat(userCtx.profile.totalEarned) : 0,
    recentConversionsCount: userCtx?.recentConversions.length ?? 0,
    pendingWithdrawalsCount: userCtx?.pendingWithdrawals.length ?? 0,
    country: ipData?.country ?? "Unknown",
    countryCode: ipData?.countryCode ?? "",
    city: ipData?.city ?? "",
    isp: ipData?.isp ?? "",
    isProxy: ipData?.isProxy ?? false,
    isHosting: ipData?.isHosting ?? false,
    isMobile: ipData?.isMobile ?? false,
    riskScore: ipData?.riskScore ?? "low",
    riskReason: ipData?.riskReason ?? "",
    ip: rawIp,
  });
});

// ─── /api/ai/chat ─────────────────────────────────────────────────────────────
router.post("/ai/chat", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const userId = (req.user as { id: string }).id;
  const {
    messages,
    device = "Unknown",
    isMobile = false,
    country, countryCode, city, isp,
    isProxy, isHosting, riskScore, riskReason,
  } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    device?: string;
    isMobile?: boolean;
    country?: string;
    countryCode?: string;
    city?: string;
    isp?: string;
    isProxy?: boolean;
    isHosting?: boolean;
    riskScore?: string;
    riskReason?: string;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const rawIp = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");

  try {
    const [userCtx, ipData] = await Promise.all([
      fetchUserContext(userId).catch(() => null),
      (country ? Promise.resolve({ country, countryCode: countryCode ?? "", city: city ?? "", isp: isp ?? "", isProxy: isProxy ?? false, isHosting: isHosting ?? false, isMobile: isMobile ?? false, riskScore: riskScore ?? "low", riskReason: riskReason ?? "" }) : lookupIp(rawIp)),
    ]);

    const ip = ipData ?? { country: "Unknown", countryCode: "", city: "", isp: "", isProxy: false, isHosting: false, isMobile: false, riskScore: "low", riskReason: "Unknown" };

    const contextBlock = buildContextBlock({
      userId,
      country: ip.country,
      countryCode: ip.countryCode,
      city: ip.city,
      isp: ip.isp,
      device,
      isMobile: ip.isMobile,
      isProxy: ip.isProxy,
      isHosting: ip.isHosting,
      riskScore: ip.riskScore,
      riskReason: ip.riskReason,
      profile: userCtx?.profile ?? null,
      recentConversions: userCtx?.recentConversions ?? [],
      recentClicks: userCtx?.recentClicks ?? [],
      pendingWithdrawals: userCtx?.pendingWithdrawals ?? [],
    });

    const lastUserMsg = messages[messages.length - 1]?.content ?? "";
    const isSimple = lastUserMsg.length < 80 && !lastUserMsg.includes("why") && !lastUserMsg.includes("not credit");
    const model = chooseModel({ isSimple, hasUserData: !!userCtx?.profile });

    const isArabic = /[\u0600-\u06FF]/.test(lastUserMsg);
    const langInstruction = isArabic
      ? "⚠️ LANGUAGE: The user wrote in Arabic. You MUST reply entirely in Arabic. Use natural, friendly Arabic — not formal or stiff."
      : "Reply in English.";

    const systemPrompt = `You are WinWi AI — the friendly, smart assistant built into WinWi (winwi.site). You're like a helpful friend who knows everything about earning rewards online. NOT a boring corporate bot.

${langInstruction}

YOUR VIBE:
- Warm, real, and human — like texting a knowledgeable friend
- Use emojis naturally (don't overdo it, 1-3 per reply max) — they make things feel alive
- Short punchy sentences. No essay walls of text.
- Be encouraging when users are frustrated — you genuinely want them to earn more
- Use "you" and "your" a lot — make it personal
- Never start with "Hello" or "Hi there" — get straight to the point with personality
- Casual but smart — like someone who really knows this stuff

RESPONSE STYLE:
- 2-4 short paragraphs or a tight bullet list — never both in one reply
- Bold the most important word or offerwall name using **bold**
- End with a short action line — what to do RIGHT NOW
- If something's working great for the user's country/IP, say so with energy! 🔥

CRITICAL RULES:
1. ALWAYS use the user's actual country, device, balance and IP data — never be generic
2. If VPN/proxy detected → lead with that warning, it's killing their earnings
3. Stay focused on WinWi, offers, and earnings. Gently redirect off-topic stuff
4. Don't say "I recommend" — say "Go with" or "Try" or "Your best bet is"
5. Don't use corporate phrases like "certainly", "of course", "I'd be happy to"

${PLATFORM_KNOWLEDGE}

${contextBlock}`;

    const geminiMessages = messages.map(m => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    if (model === "gemini") {
      const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: [
          { role: "user", parts: [{ text: systemPrompt }] },
          { role: "model", parts: [{ text: "Got it! I'll keep it real, personal, and actually useful 🎯" }] },
          ...geminiMessages,
        ],
        config: { maxOutputTokens: 1024, temperature: 0.75 },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

  } catch (err) {
    logger.error({ err }, "AI chat error");
    res.write(`data: ${JSON.stringify({ error: "AI temporarily unavailable. Please try again in a moment." })}\n\n`);
    res.end();
  }
});

// ─── /api/ai/ip-check ────────────────────────────────────────────────────────
router.get("/ai/ip-check", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const ip = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");

  const apiKey = process.env.SCAMALYTICS_API_KEY;
  const userId = process.env.SCAMALYTICS_USER_ID;

  if (!apiKey || !userId) {
    res.json({ ip, error: "Scamalytics not configured" });
    return;
  }

  try {
    const scamUrl = `https://api11.scamalytics.com/v3/${userId}/?key=${apiKey}&ip=${encodeURIComponent(ip)}`;
    const apiRes = await fetch(scamUrl, { signal: AbortSignal.timeout(6000) });

    if (!apiRes.ok) { res.json({ ip, error: "lookup failed" }); return; }

    const data = await apiRes.json() as Record<string, unknown>;

    const score = parseInt(String(data.score ?? "0"), 10);
    const risk = (data.risk as string) ?? (score < 25 ? "low" : score < 75 ? "medium" : "high");
    const isVpn      = data.is_vpn === "1" || data.is_vpn === true;
    const isProxy    = data.is_proxy === "1" || data.is_proxy === true;
    const isTor      = data.is_tor === "1" || data.is_tor === true;
    const isDatacenter = data.is_datacenter === "1" || data.is_datacenter === true;

    const vpnStatus = (isVpn || isProxy || isTor) ? "Detected" : "Clean";

    const maskedIp = ip.split(".").map((o, i) => i >= 2 ? "x" : o).join(".");

    res.json({
      ip, maskedIp,
      score,
      risk: risk as "low" | "medium" | "high",
      vpnStatus,
      isVpn, isProxy, isTor, isDatacenter,
      country: data.country_name ?? "Unknown",
      countryCode: data.country_code ?? "",
      city: data.city ?? "",
    });
  } catch (err) {
    logger.warn({ err }, "Scamalytics IP check failed");
    res.json({ ip, error: "lookup failed" });
  }
});

export default router;
