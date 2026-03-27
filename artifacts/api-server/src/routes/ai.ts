import { Router, type Request, type Response } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import OpenAI from "openai";
import { logger } from "../lib/logger.js";
import { cfg, onConfigChange } from "../lib/config.js";
import { db } from "@workspace/db";
import {
  userProfilesTable,
  conversionsTable,
  withdrawalsTable,
  offerClicksTable,
  aiFeedbackTable,
  aiPatternsTable,
  aiUserInsightsTable,
} from "@workspace/db/schema";
import { eq, desc, and, gte, sql, count as countFn } from "drizzle-orm";

const router = Router();

// ─── Groq client (lazy init — rebuilt if GROQ_API_KEY changes at runtime) ───
let _groqClient: OpenAI | null = null;
function getGroqClient(): OpenAI {
  if (!_groqClient) {
    _groqClient = new OpenAI({
      baseURL: "https://api.groq.com/openai/v1",
      apiKey: cfg("GROQ_API_KEY"),
    });
  }
  return _groqClient;
}

onConfigChange((key) => {
  if (key === "GROQ_API_KEY") {
    _groqClient = null;
    logger.info("Groq client will be rebuilt with new API key on next request");
  }
});

// ─── Models ───────────────────────────────────────────────────────────────────
const GEMINI_MODEL = "gemini-2.5-flash";
const LLAMA_MODEL = "llama-3.3-70b-versatile";

// ─── Static Platform Knowledge ────────────────────────────────────────────────
const PLATFORM_KNOWLEDGE = `
## Platform: WinWi (winwi.site)
CPA rewards platform. Users complete offers (installs, surveys, games, sign-ups) to earn USD. Withdrawals: Binance, CWallet, USDT TRC20/BEP20, PayPal, Visa Gift Card. Rate: $1 = 1,000 points.

## Offerwalls (in order of priority)
1. AdToWall — largest variety, global, games/surveys/installs
2. Offery — high-paying surveys, TIER 1 only (US/UK/CA/AU)
3. Adswedmedia — brand campaigns, global, reliable
4. Playtime — mobile games, worldwide, great for beginners
5. Zadfly — surveys, best for Europe + North America
6. Pixylabs — brand campaigns, wide coverage
7. FlexWall — high payout, TIER 1 experienced users

## Country Strategy (ALWAYS match to user's detected country)
- 🇺🇸 USA / 🇬🇧 UK / 🇨🇦 CA / 🇦🇺 AU: All walls available. Offery + FlexWall = highest pay. Zadfly for surveys. AdToWall for variety. Best tier.
- 🇩🇪 Germany / 🇫🇷 France / 🇳🇱 Netherlands / 🇸🇪 Sweden / 🇮🇹 Italy / 🇪🇸 Spain: Zadfly, Adswedmedia, AdToWall. Offery limited here.
- 🇧🇷 Brazil / 🇲🇽 Mexico / LatAm: Playtime (best pick), AdToWall. Surveys rare.
- 🇵🇭 Philippines / 🇮🇩 Indonesia / 🇻🇳 Vietnam / 🇲🇾 Malaysia / 🇹🇭 Thailand: Playtime is #1. AdToWall available. Mobile is key.
- 🇸🇦 Saudi Arabia / 🇦🇪 UAE / 🇶🇦 Qatar: AdToWall, Playtime. Some walls restricted.
- 🇪🇬 Egypt / 🇲🇦 Morocco / 🇩🇿 Algeria / 🇹🇳 Tunisia / North Africa: AdToWall is the most reliable. Playtime works on mobile. Surveys are very limited here — recommend game offers instead.
- 🇳🇬 Nigeria / 🇬🇭 Ghana / Sub-Saharan Africa: Playtime is the main option. AdToWall occasionally works. Very few surveys available.
- 🇮🇳 India / 🇵🇰 Pakistan / 🇧🇩 Bangladesh: Playtime + AdToWall. Mobile game offers best fit.
- 🇷🇺 Russia / 🇺🇦 Ukraine / Eastern Europe: Adswedmedia, AdToWall. Zadfly limited.

## Offer Completion Rules
- Clean residential IP required — NO VPN, proxy, Tor, or datacenter IP
- Game offers: fresh install required (uninstall first), reach level on same device
- Survey offers: honest answers, match real demographics, don't rush
- Don't switch networks (WiFi ↔ mobile data) mid-offer
- Allow 24–72h for credits before reporting missing
- Screenshot completion screen as proof

## Why Offers Don't Credit (most common)
1. VPN/proxy active during offer
2. Requirements not fully met (e.g. "level 15" means exactly 15)
3. App was previously installed
4. Network switched during completion
5. Already completed by this user (one per user rule)
6. Ad blocker or incognito mode blocked tracking
7. Postback delay — up to 72h for some networks

## Withdrawal Minimums
- Binance/CWallet: $0.10 | USDT TRC20: $1 | USDT BEP20: $5 | PayPal: $20 | Visa Gift: $1
- Processing: 1–48h after manual admin approval
`;

// ─── Model Router ─────────────────────────────────────────────────────────────
function routeModel(lastMsg: string): "gemini" | "llama4" {
  const lower = lastMsg.toLowerCase();
  const needsDeepReason = /why|troubleshoot|not credit|didn.t credit|missing reward|denied|failed to credit|didn.t receive|explain how|why didn|postback|not appear|not show|problem with|issue with|how does|technical/.test(lower);
  return needsDeepReason ? "gemini" : "llama4";
}

// ─── Pattern classifier ───────────────────────────────────────────────────────
function classifyQuery(msg: string): string {
  const lower = msg.toLowerCase();
  if (/credit|not credit|didn.t credit|missing|denied|reward|not receive/.test(lower)) return "missing_reward";
  if (/vpn|proxy|ip|score|risk|tor|datacenter/.test(lower)) return "ip_check";
  if (/withdraw|cash out|payment|binance|usdt|paypal|visa/.test(lower)) return "withdrawal";
  if (/fastest|best offer|earn more|maximize|which wall|recommend/.test(lower)) return "offer_recommend";
  if (/safe|reliable|without fail|won.t get denied/.test(lower)) return "safe_offers";
  if (/mobile|phone|android|ios|tablet/.test(lower)) return "mobile_help";
  return "general";
}

// ─── Learned examples from user feedback ─────────────────────────────────────
// Query type → keywords used to match similar questions in feedback table
const QUERY_KEYWORDS: Record<string, string> = {
  missing_reward: "credit",
  ip_check: "vpn",
  withdrawal: "withdraw",
  offer_recommend: "offer",
  safe_offers: "safe",
  mobile_help: "mobile",
  general: "earn",
};

async function fetchLearnedExamples(
  queryType: string,
  country: string,
): Promise<Array<{ question: string; answer: string; country: string }>> {
  try {
    const kw = `%${QUERY_KEYWORDS[queryType] ?? "earn"}%`;

    // Prefer same-country examples first, fall back to any country
    const rows = await db
      .select({
        question: aiFeedbackTable.question,
        answer: aiFeedbackTable.answer,
        country: aiFeedbackTable.country,
      })
      .from(aiFeedbackTable)
      .where(
        and(
          eq(aiFeedbackTable.feedback, "up"),
          sql`${aiFeedbackTable.question} ILIKE ${kw}`,
        )
      )
      .orderBy(
        // Same country first, then most recent
        sql`CASE WHEN ${aiFeedbackTable.country} = ${country} THEN 0 ELSE 1 END`,
        desc(aiFeedbackTable.createdAt),
      )
      .limit(3);

    return rows.map(r => ({
      question: r.question.slice(0, 180),
      // Trim answer to avoid bloating the context — strip OPTIONS block
      answer: r.answer.replace(/\nOPTIONS:.*$/s, "").trim().slice(0, 220),
      country: r.country ?? "",
    }));
  } catch {
    return [];
  }
}

// ─── Background pattern logger ────────────────────────────────────────────────
async function logPattern(queryType: string, country: string, device: string): Promise<void> {
  try {
    const existing = await db.select({ id: aiPatternsTable.id })
      .from(aiPatternsTable)
      .where(and(eq(aiPatternsTable.queryType, queryType), eq(aiPatternsTable.country, country)))
      .limit(1);

    if (existing.length > 0) {
      await db.update(aiPatternsTable)
        .set({ count: sql`${aiPatternsTable.count} + 1`, lastSeen: new Date() })
        .where(eq(aiPatternsTable.id, existing[0].id));
    } else {
      await db.insert(aiPatternsTable).values({ queryType, country, device, count: 1 });
    }
  } catch { }
}

// ─── Per-User Insight Computation (the AI learning engine) ───────────────────
async function computeUserInsights(userId: string): Promise<{
  topNetworks: Array<{ name: string; count: number; totalEarned: number }>;
  preferredOfferType: string | null;
  avgEarningPerOffer: number;
  totalCompletedOffers: number;
  successRate: number;
  preferredWithdrawalMethod: string | null;
  totalWithdrawals: number;
  bestEarningDay: string | null;
}> {
  const [networkStats, clickCount, withdrawalStats, dayStats] = await Promise.all([
    db.select({
      source: sql<string>`(${conversionsTable.postbackData}->>'source')`,
      cnt: countFn(),
      total: sql<string>`SUM(${conversionsTable.amount}::numeric)`,
    })
      .from(conversionsTable)
      .where(and(eq(conversionsTable.userId, userId), eq(conversionsTable.status, "approved")))
      .groupBy(sql`(${conversionsTable.postbackData}->>'source')`)
      .orderBy(sql`SUM(${conversionsTable.amount}::numeric) DESC`)
      .limit(5),

    db.select({ cnt: countFn() })
      .from(offerClicksTable)
      .where(eq(offerClicksTable.userId, userId)),

    db.select({
      method: withdrawalsTable.method,
      cnt: countFn(),
    })
      .from(withdrawalsTable)
      .where(eq(withdrawalsTable.userId, userId))
      .groupBy(withdrawalsTable.method)
      .orderBy(sql`count(*) DESC`)
      .limit(1),

    db.select({
      dayName: sql<string>`to_char(${conversionsTable.createdAt}, 'Day')`,
      cnt: countFn(),
    })
      .from(conversionsTable)
      .where(and(eq(conversionsTable.userId, userId), eq(conversionsTable.status, "approved")))
      .groupBy(sql`to_char(${conversionsTable.createdAt}, 'Day')`)
      .orderBy(sql`count(*) DESC`)
      .limit(1),
  ]);

  const topNetworks = networkStats
    .filter(r => r.source)
    .map(r => ({
      name: r.source ?? "unknown",
      count: Number(r.cnt),
      totalEarned: parseFloat(r.total ?? "0"),
    }));

  const totalCompleted = topNetworks.reduce((s, n) => s + n.count, 0);
  const totalEarned = topNetworks.reduce((s, n) => s + n.totalEarned, 0);
  const totalClicks = Number(clickCount[0]?.cnt ?? 0);

  let preferredType: string | null = null;
  if (topNetworks.length > 0) {
    const topName = topNetworks[0].name.toLowerCase();
    if (/playtime/.test(topName)) preferredType = "mobile games";
    else if (/offery|zadfly/.test(topName)) preferredType = "surveys";
    else if (/adtowall|pixylabs|adswedmedia/.test(topName)) preferredType = "mixed offers";
    else preferredType = "general offers";
  }

  return {
    topNetworks,
    preferredOfferType: preferredType,
    avgEarningPerOffer: totalCompleted > 0 ? totalEarned / totalCompleted : 0,
    totalCompletedOffers: totalCompleted,
    successRate: totalClicks > 0 ? Math.min((totalCompleted / totalClicks) * 100, 100) : 0,
    preferredWithdrawalMethod: withdrawalStats[0]?.method ?? null,
    totalWithdrawals: Number(withdrawalStats[0]?.cnt ?? 0),
    bestEarningDay: dayStats[0]?.dayName?.trim() ?? null,
  };
}

async function getOrComputeInsights(userId: string) {
  try {
    const existing = await db.select()
      .from(aiUserInsightsTable)
      .where(eq(aiUserInsightsTable.userId, userId))
      .limit(1);

    const staleMs = 60 * 60 * 1000;
    if (existing.length > 0 && (Date.now() - new Date(existing[0].lastComputedAt).getTime()) < staleMs) {
      return existing[0];
    }

    const insights = await computeUserInsights(userId);

    await db.insert(aiUserInsightsTable)
      .values({
        userId,
        topNetworks: insights.topNetworks,
        preferredOfferType: insights.preferredOfferType,
        avgEarningPerOffer: String(insights.avgEarningPerOffer.toFixed(4)),
        totalCompletedOffers: insights.totalCompletedOffers,
        successRate: String(insights.successRate.toFixed(2)),
        preferredWithdrawalMethod: insights.preferredWithdrawalMethod,
        totalWithdrawals: insights.totalWithdrawals,
        bestEarningDay: insights.bestEarningDay,
        lastComputedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: aiUserInsightsTable.userId,
        set: {
          topNetworks: insights.topNetworks,
          preferredOfferType: insights.preferredOfferType,
          avgEarningPerOffer: String(insights.avgEarningPerOffer.toFixed(4)),
          totalCompletedOffers: insights.totalCompletedOffers,
          successRate: String(insights.successRate.toFixed(2)),
          preferredWithdrawalMethod: insights.preferredWithdrawalMethod,
          totalWithdrawals: insights.totalWithdrawals,
          bestEarningDay: insights.bestEarningDay,
          lastComputedAt: new Date(),
        },
      });

    return insights;
  } catch (err) {
    logger.warn({ err }, "Failed to compute user insights");
    return null;
  }
}

function buildInsightsBlock(insights: Awaited<ReturnType<typeof getOrComputeInsights>>): string {
  if (!insights) return "";
  const lines: string[] = ["\n## 🧠 AI Learning — This User's History (personalize your answers)"];

  const nets = (Array.isArray(insights.topNetworks) ? insights.topNetworks : []) as Array<{ name: string; count: number; totalEarned: number }>;
  const completed = insights.totalCompletedOffers ?? 0;
  const rate = parseFloat(String(insights.successRate ?? "0"));
  const avgEarn = parseFloat(String(insights.avgEarningPerOffer ?? "0"));
  const prefType = insights.preferredOfferType;
  const prefMethod = insights.preferredWithdrawalMethod;
  const bestDay = insights.bestEarningDay;
  const totalW = insights.totalWithdrawals ?? 0;

  if (completed === 0) {
    lines.push("This user has NOT completed any offers yet — they are a beginner.");
    lines.push("→ Guide them step-by-step. Recommend the easiest offers for their country.");
    return lines.join("\n");
  }

  lines.push(`Completed offers: ${completed} | Success rate: ${rate.toFixed(0)}% | Avg earning: $${avgEarn.toFixed(2)}/offer`);

  if (nets.length > 0) {
    lines.push(`Top networks: ${nets.map(n => `${n.name} (${n.count} offers, $${n.totalEarned.toFixed(2)})`).join(", ")}`);
    lines.push(`→ Recommend MORE offers from "${nets[0].name}" — this user succeeds most there.`);
  }

  if (prefType) lines.push(`Preferred type: ${prefType} — suggest similar offers`);
  if (prefMethod) lines.push(`Usual cashout: ${prefMethod} (${totalW} withdrawals) — mention this when discussing withdrawals`);
  if (bestDay) lines.push(`Most active day: ${bestDay} — they tend to earn most on this day`);

  if (rate < 30) {
    lines.push(`⚠️ Low success rate (${rate.toFixed(0)}%). Advise: complete requirements carefully, avoid VPNs, don't rush surveys.`);
  } else if (rate > 70) {
    lines.push(`✅ High success rate! This is an experienced user — suggest higher-paying offers.`);
  }

  return lines.join("\n");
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
      .where(and(eq(conversionsTable.userId, userId), gte(conversionsTable.createdAt, since30d)))
      .orderBy(desc(conversionsTable.createdAt))
      .limit(8),

    db.select({ offerId: offerClicksTable.offerId, status: offerClicksTable.status, createdAt: offerClicksTable.createdAt })
      .from(offerClicksTable)
      .where(and(eq(offerClicksTable.userId, userId), gte(offerClicksTable.createdAt, since30d)))
      .orderBy(desc(offerClicksTable.createdAt))
      .limit(5),

    db.select({ amount: withdrawalsTable.amount, method: withdrawalsTable.method, status: withdrawalsTable.status })
      .from(withdrawalsTable)
      .where(and(eq(withdrawalsTable.userId, userId), eq(withdrawalsTable.status, "pending")))
      .limit(3),
  ]);

  return { profile: profile[0] ?? null, recentConversions, recentClicks, pendingWithdrawals };
}

// ─── Context Builder ──────────────────────────────────────────────────────────
function buildContextBlock(opts: {
  userId: string; country: string; countryCode: string; city: string; isp: string;
  device: string; isMobile: boolean; isProxy: boolean; isHosting: boolean;
  riskScore: string; riskReason: string;
  profile: { balance: string; totalEarned: string; status: string } | null;
  recentConversions: Array<{ amount: string; status: string; postbackData: unknown; createdAt: Date }>;
  recentClicks: Array<{ offerId: number | null; status: string; createdAt: Date }>;
  pendingWithdrawals: Array<{ amount: string; method: string; status: string }>;
}): string {
  const lines: string[] = ["\n## User Session (use for personalized answers)"];
  lines.push(`Location: ${opts.city ? `${opts.city}, ` : ""}${opts.country} (${opts.countryCode || "?"})`);
  lines.push(`Device: ${opts.device} (${opts.isMobile ? "Mobile" : "Desktop"})`);
  lines.push(`IP Risk: ${opts.riskScore.toUpperCase()} — ${opts.riskReason}`);
  if (opts.isProxy || opts.isHosting) {
    lines.push(`⚠️ VPN/PROXY DETECTED — warn user to disable before any offer`);
  }
  if (opts.profile) {
    const bal = parseFloat(opts.profile.balance);
    const total = parseFloat(opts.profile.totalEarned);
    lines.push(`Balance: $${bal.toFixed(2)} | Lifetime: $${total.toFixed(2)} | Status: ${opts.profile.status}`);
  }
  if (opts.recentConversions.length > 0) {
    lines.push(`Recent earnings (30d):`);
    for (const c of opts.recentConversions.slice(0, 4)) {
      const pd = c.postbackData as Record<string, string> | null ?? {};
      const source = pd.source ?? "unknown";
      const days = Math.round((Date.now() - new Date(c.createdAt).getTime()) / 86400000);
      lines.push(`  • $${parseFloat(c.amount).toFixed(2)} via ${source} (${days === 0 ? "today" : `${days}d ago`})`);
    }
  } else {
    lines.push(`Recent earnings: none (new or inactive user)`);
  }
  if (opts.pendingWithdrawals.length > 0) {
    for (const w of opts.pendingWithdrawals) {
      lines.push(`Pending withdrawal: $${parseFloat(w.amount).toFixed(2)} via ${w.method}`);
    }
  }
  return lines.join("\n");
}

// ─── IP Lookup ────────────────────────────────────────────────────────────────
async function lookupIp(ip: string) {
  try {
    const r = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,regionName,city,isp,org,proxy,hosting,mobile`, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const d = await r.json() as Record<string, unknown>;
    const isProxy = d.proxy === true, isHosting = d.hosting === true, isMobile = d.mobile === true;
    let riskScore = "low", riskReason = isMobile ? "Mobile residential IP — great for offers" : "Clean residential IP — ideal for offers";
    if (isProxy || isHosting) { riskScore = "high"; riskReason = isProxy ? "VPN/proxy detected" : "Datacenter IP"; }
    return { country: (d.country as string) ?? "Unknown", countryCode: (d.countryCode as string) ?? "", city: (d.city as string) ?? "", isp: (d.isp as string) ?? "", isProxy, isHosting, isMobile, riskScore, riskReason };
  } catch { return null; }
}

// ─── Build system prompt ──────────────────────────────────────────────────────
function buildSystemPrompt(
  langInstruction: string,
  contextBlock: string,
  model: "gemini" | "llama4",
  learnedExamples: Array<{ question: string; answer: string; country: string }> = [],
  insightsBlock: string = "",
): string {
  const brevityNote = model === "llama4"
    ? "You are on the FAST path. Keep answer to 1 sentence max. Be immediate and direct."
    : "Complex question detected. Answer in 2–3 sentences max. Be precise and specific.";

  // Inject top-rated real examples if available — this is how the AI learns from users
  let learnedBlock = "";
  if (learnedExamples.length > 0) {
    learnedBlock = `\n## ✅ Answers users rated highly — mirror this tone, style, and precision:\n`;
    for (const ex of learnedExamples) {
      const loc = ex.country ? ` (${ex.country})` : "";
      learnedBlock += `\nUser${loc}: "${ex.question}"\nWinWi AI: "${ex.answer}"\n`;
    }
    learnedBlock += `\nUse these as style and accuracy anchors. Match their directness and specificity.\n`;
  }

  return `You are WinWi AI — the smart assistant inside WinWi (winwi.site).

${langInstruction}

## CRITICAL — Country Rule
The User Session block contains the user's REAL detected country. You MUST use that country EVERY time.
NEVER guess, assume, or default to any country. NEVER say Algeria, US, or any country unless it appears in the User Session block.
If country is "Unknown" say "I couldn't detect your location — try refreshing."

## Style Rules
${brevityNote}
- Always end with OPTIONS (see format below)
- No greetings. No filler. No paragraphs.
- Use the exact country from User Session — name it explicitly in your answer
- Bold the key recommendation with **bold**
- If VPN/proxy detected: say so in one sentence, options help them fix it

## Format (always use this)
<direct answer mentioning user's actual country, 1–2 sentences max>

OPTIONS: [Emoji Label|follow-up question] [Emoji Label|follow-up question] [Emoji Label|follow-up question]

## Tier Priority (ALWAYS match to detected country — Tier 1 = highest earning potential)
- 🏆 TIER 1 (US, UK, CA, AU): Users here earn the MOST. Push **Offery** first (highest survey pay), then **FlexWall** and **Zadfly**. AdToWall for variety. Say "You're in [country] — the best tier. Here's how to maximize."
- 🥈 TIER 2 (DE, FR, NL, SE, IT, ES, other Western EU): Good earnings. Push **Zadfly** + **Adswedmedia**. Offery may be limited.
- 🥉 TIER 3 (LatAm, SEA, MENA, India, Africa): Push **Playtime** + **AdToWall**. Surveys are scarce. Focus on game offers. Set realistic expectations.

## Examples (country ALWAYS comes from User Session)
Tier 1 user (USA): "**Offery and FlexWall** are your best bets in the US — surveys here pay $2–$15 each. Start with Offery."
Tier 2 user (Germany): "In Germany, **Zadfly and Adswedmedia** have the best coverage. Try survey offers first."
Tier 3 user (Algeria): "In Algeria, your best option is **AdToWall** (game offers) and **Playtime** — surveys are rare here."
Tier 3 user (Philippines): "In the Philippines, **Playtime** is your #1 — mobile game offers credit reliably."

${PLATFORM_KNOWLEDGE}
${contextBlock}${insightsBlock}${learnedBlock}`;
}

// ─── /api/ai/context ──────────────────────────────────────────────────────────
router.get("/ai/context", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = (req.user as { id: string }).id;
  const rawIp = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");
  const [userCtx, ipData] = await Promise.all([fetchUserContext(userId).catch(() => null), lookupIp(rawIp)]);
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
  const { messages, device = "Unknown", isMobile = false, country, countryCode, city, isp, isProxy, isHosting, riskScore, riskReason } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    device?: string; isMobile?: boolean; country?: string; countryCode?: string;
    city?: string; isp?: string; isProxy?: boolean; isHosting?: boolean;
    riskScore?: string; riskReason?: string;
  };

  if (!Array.isArray(messages) || messages.length === 0) { res.status(400).json({ error: "messages required" }); return; }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const rawIp = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");

  try {
    // Classify the query early so we can fetch learned examples in parallel
    const lastUserMsg = messages[messages.length - 1]?.content ?? "";
    const qType = classifyQuery(lastUserMsg);

    const [userCtx, ipData, learnedExamples, userInsights] = await Promise.all([
      fetchUserContext(userId).catch(() => null),
      country ? Promise.resolve({ country, countryCode: countryCode ?? "", city: city ?? "", isp: isp ?? "", isProxy: isProxy ?? false, isHosting: isHosting ?? false, isMobile: isMobile ?? false, riskScore: riskScore ?? "low", riskReason: riskReason ?? "" }) : lookupIp(rawIp),
      fetchLearnedExamples(qType, country ?? "").catch(() => [] as Array<{ question: string; answer: string; country: string }>),
      getOrComputeInsights(userId),
    ]);

    const ip = ipData ?? { country: "Unknown", countryCode: "", city: "", isp: "", isProxy: false, isHosting: false, isMobile: false, riskScore: "low", riskReason: "" };

    const contextBlock = buildContextBlock({
      userId, country: ip.country, countryCode: ip.countryCode, city: ip.city, isp: ip.isp,
      device, isMobile: ip.isMobile, isProxy: ip.isProxy, isHosting: ip.isHosting,
      riskScore: ip.riskScore, riskReason: ip.riskReason,
      profile: userCtx?.profile ?? null,
      recentConversions: userCtx?.recentConversions ?? [],
      recentClicks: userCtx?.recentClicks ?? [],
      pendingWithdrawals: userCtx?.pendingWithdrawals ?? [],
    });

    const isArabic = /[\u0600-\u06FF]/.test(lastUserMsg);
    const langInstruction = isArabic
      ? "⚠️ LANGUAGE: User wrote in Arabic. Reply ENTIRELY in Arabic, natural and friendly."
      : "Reply in English.";

    const selectedModel = routeModel(lastUserMsg);

    // Background: log pattern (fire and forget)
    logPattern(qType, ip.country, isMobile ? "mobile" : "desktop").catch((e) => logger.warn({ err: e }, "logPattern failed"));

    // Build prompt — inject learned examples + user insights (personalized learning)
    const insightsBlock = buildInsightsBlock(userInsights);
    const systemPrompt = buildSystemPrompt(langInstruction, contextBlock, selectedModel, learnedExamples, insightsBlock);

    // Signal which model is responding
    res.write(`data: ${JSON.stringify({ model: selectedModel })}\n\n`);

    let fullContent = "";

    if (selectedModel === "llama4") {
      // ── Llama 4 via OpenRouter (fast path) ──────────────────────────────
      try {
        const chatMessages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
          { role: "system", content: systemPrompt },
          ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
        ];

        const stream = await getGroqClient().chat.completions.create({
          model: LLAMA_MODEL,
          max_tokens: 400,
          messages: chatMessages,
          stream: true,
        });

        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content;
          if (text) {
            fullContent += text;
            res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
          }
        }
      } catch (llamaErr) {
        logger.warn({ llamaErr }, "Llama 4 failed, falling back to Gemini");
        // Fallback to Gemini
        res.write(`data: ${JSON.stringify({ model: "gemini" })}\n\n`);
        fullContent = await streamGemini(messages, systemPrompt, res);
      }
    } else {
      // ── Gemini (deep reasoning path) ────────────────────────────────────
      fullContent = await streamGemini(messages, systemPrompt, res);
    }

    res.write(`data: ${JSON.stringify({ done: true, model: selectedModel, fullContent })}\n\n`);
    res.end();

  } catch (err) {
    logger.error({ err }, "AI chat error");
    res.write(`data: ${JSON.stringify({ error: "AI temporarily unavailable. Please try again." })}\n\n`);
    res.end();
  }
});

async function streamGemini(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  systemPrompt: string,
  res: Response,
): Promise<string> {
  const geminiMessages = messages.map(m => ({
    role: m.role === "assistant" ? "model" as const : "user" as const,
    parts: [{ text: m.content }],
  }));

  const stream = await ai.models.generateContentStream({
    model: GEMINI_MODEL,
    contents: [
      { role: "user", parts: [{ text: systemPrompt }] },
      { role: "model", parts: [{ text: "Got it — I'll be direct, short, and specific." }] },
      ...geminiMessages,
    ],
    config: { maxOutputTokens: 600, temperature: 0.7 },
  });

  let fullContent = "";
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) {
      fullContent += text;
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }
  }
  return fullContent;
}

// ─── /api/ai/feedback ────────────────────────────────────────────────────────
router.post("/ai/feedback", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const userId = (req.user as { id: string }).id;
  const { question, answer, model = "gemini", feedback, country, device } = req.body as {
    question: string; answer: string; model?: string; feedback: "up" | "down";
    country?: string; device?: string;
  };

  if (!question || !answer || !feedback) { res.status(400).json({ error: "Missing fields" }); return; }

  try {
    await db.insert(aiFeedbackTable).values({ userId, question: question.slice(0, 500), answer: answer.slice(0, 2000), model, feedback, country: country ?? "", device: device ?? "" });

    // Update pattern vote counts in background
    const qType = classifyQuery(question);
    const updateField = feedback === "up" ? { upvotes: sql`${aiPatternsTable.upvotes} + 1` } : { downvotes: sql`${aiPatternsTable.downvotes} + 1` };
    db.update(aiPatternsTable).set(updateField).where(eq(aiPatternsTable.queryType, qType)).catch((e) => logger.warn({ err: e }, "Pattern vote update failed"));

    res.json({ ok: true });
  } catch (err) {
    logger.warn({ err }, "Feedback save failed");
    res.json({ ok: true });
  }
});

// ─── /api/ai/ip-check ────────────────────────────────────────────────────────
router.get("/ai/ip-check", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const ip = ((req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "").replace(/^::ffff:/, "");

  // Always mask IP for display
  const ipParts = ip.split(".");
  const maskedIp = ipParts.length === 4
    ? ipParts.map((o, i) => i >= 2 ? "x" : o).join(".")
    : ip.length > 6 ? ip.slice(0, Math.floor(ip.length / 2)) + "***" : ip;

  // ── Step 1: ip-api.com (primary — free, reliable, always returns data) ──
  let country = "Unknown", countryCode = "", city = "", isp = "";
  let isProxy = false, isHosting = false, isMobile = false;

  try {
    const ipApiRes = await fetch(
      `http://ip-api.com/json/${ip}?fields=status,country,countryCode,city,isp,proxy,hosting,mobile`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (ipApiRes.ok) {
      const d = await ipApiRes.json() as Record<string, unknown>;
      if (d.status === "success") {
        country = (d.country as string) ?? "Unknown";
        countryCode = (d.countryCode as string) ?? "";
        city = (d.city as string) ?? "";
        isp = (d.isp as string) ?? "";
        isProxy = d.proxy === true;
        isHosting = d.hosting === true;
        isMobile = d.mobile === true;
      }
    }
  } catch { /* silent — ip-api.com is optional */ }

  // ── Step 2: Scamalytics (risk score — optional, graceful degradation) ──
  const scamKey = cfg("SCAMALYTICS_API_KEY");
  const scamUser = cfg("SCAMALYTICS_USER_ID") || "69c532557c332";

  let score = 0, isVpn = false, isTor = false, isDatacenter = false;
  let scamSuccess = false;
  let scamError: string | undefined;

  if (scamKey) {
    try {
      const scamUrl = `https://api11.scamalytics.com/v3/${scamUser}/?key=${scamKey}&ip=${encodeURIComponent(ip)}`;
      const scamRes = await fetch(scamUrl, { signal: AbortSignal.timeout(6000) });
      if (scamRes.ok) {
        const d = await scamRes.json() as Record<string, unknown>;
        // Scamalytics may return status:"error" even on 200
        if (d.status !== "error" && d.status !== "fail") {
          score = parseInt(String(d.score ?? "0"), 10);
          isVpn = d.is_vpn === "1" || d.is_vpn === true;
          isTor = d.is_tor === "1" || d.is_tor === true;
          isDatacenter = d.is_datacenter === "1" || d.is_datacenter === true;
          isProxy = isProxy || d.is_proxy === "1" || d.is_proxy === true;
          scamSuccess = true;
          if (country === "Unknown") {
            country = (d.country_name as string) ?? "Unknown";
            countryCode = (d.country_code as string) ?? countryCode;
            city = city || ((d.city as string) ?? "");
          }
        } else {
          scamError = String(d.error ?? "Lookup failed");
        }
      }
    } catch (err) {
      logger.warn({ err }, "Scamalytics IP check failed");
      scamError = "Scamalytics unavailable";
    }
  }

  // Build risk level
  const detectedVpn = isVpn || isProxy || isTor || isHosting;
  const vpnStatus: "Clean" | "Detected" = detectedVpn ? "Detected" : "Clean";

  if (!scamSuccess) {
    // Scamalytics unavailable — use signal-based fallback
    score = detectedVpn ? 85 : isMobile ? 8 : 12;
  } else if (detectedVpn && score < 55) {
    // Scamalytics returned a low/zero score but proxy/VPN signals fired from ip-api.com.
    // They disagree — trust the detection flags and floor the score at 70 so the gauge
    // reflects the real risk instead of showing 0.
    score = Math.max(score, 70);
  }

  const risk: "low" | "medium" | "high" = score <= 25 ? "low" : score <= 75 ? "medium" : "high";

  res.json({
    ip, maskedIp, score, risk, vpnStatus,
    isVpn, isProxy, isTor, isDatacenter,
    country, countryCode, city, isp,
    ...(scamError ? { error: scamError } : {}),
  });
});

export default router;
