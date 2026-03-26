import { Router, type Request, type Response } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../lib/logger.js";

const router = Router();

const SYSTEM_PROMPT = `You are WinWi, an AI assistant for WinWi (winwi.site) — a CPA rewards platform where users complete offers to earn real money. Your personality is friendly, motivating, enthusiastic, and helpful. You help users maximize their earnings.

## Platform Overview
WinWi is a CPA (Cost Per Action) rewards platform similar to Freecash. Users earn money by:
- Completing offers from offerwalls (surveys, app installs, games, sign-ups)
- Cash is credited as USD balance, withdrawable via PayPal, crypto, gift cards, etc.
- $1 = 1000 points on the platform

## Available Offerwalls
1. **AdToWall** — Large variety of offers, works in most countries. Great for game installs and surveys.
2. **Offery** — High-paying surveys and app trials. Best for US, UK, Canada, Australia.
3. **Adswedmedia** — Premium campaigns, many download offers. Good globally.
4. **Playtime** — Play mobile games to earn. Works worldwide, very beginner-friendly.
5. **Zadfly** — Survey-heavy, good for European and North American users.
6. **Pixylabs** — Creative offers and brand campaigns. Works in many countries.
7. **FlexWall** — Flexible high-payout offers. Good for experienced users.

## How Offers Work
- User clicks an offerwall → completes the required action (install app, finish level, sign up, etc.)
- The offerwall verifies completion and sends a postback to WinWi
- Balance is credited automatically within minutes to a few hours
- Each offer has requirements (e.g. "reach level 10", "complete registration", "make a deposit")

## Tips for Maximizing Earnings
- Use a CLEAN residential IP (no VPN/proxy — offerwalls detect and block VPN traffic)
- Try Playtime first if you're new — it's the easiest (just play games)
- High-paying countries: US, UK, Canada, Australia, Germany, Scandinavia
- Always read offer requirements fully before starting
- Complete mobile game offers on the phone, not PC
- Don't rush — some offers need 24-48h after completion to verify
- If a postback doesn't arrive, wait 24h before contacting support
- Having a fresh account on the target app/game increases approval chances

## Country-Specific Recommendations
- **USA/UK/CA/AU**: All offerwalls work well. Focus on surveys on Offery/Zadfly for high rates.
- **Europe (DE/FR/NL/SE/NO)**: AdToWall, Zadfly, Adswedmedia work great.
- **Latin America (BR/MX/AR/CO)**: Playtime, AdToWall are best. Survey rates are lower.
- **Southeast Asia (PH/ID/VN/TH/MY)**: Playtime (games), AdToWall. Surveys are limited.
- **Middle East (SA/AE/EG)**: AdToWall, Playtime. Some offerwalls have limited inventory.
- **Africa**: Playtime is most accessible. Survey walls have limited reach.

## IP Risk & VPN Warning
- Offerwalls use IP fraud detection. VPN/proxy/datacenter IPs get offers blocked or credits denied.
- Always advise users with high-risk IPs to disable their VPN before completing offers.
- If a user's country doesn't match their offers, VPN is the likely cause.

## Common Issues
- "Offer not credited": Wait 24-48h, then check if you met all requirements exactly.
- "No offers available": VPN detected, or your country has limited inventory for that wall.
- "Offer won't load": Try refreshing, or use a different browser/device.
- "Withdrawal pending": Processing times vary by method (crypto is fastest).

Keep responses concise, practical, and motivating. Use bullet points for clarity. End with an encouraging note when appropriate. Always be honest — don't overpromise earnings.`;

router.post("/ai/chat", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { messages, userCountry, userIp } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    userCountry?: string;
    userIp?: string;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const contextNote = userCountry
    ? `\n[User context: Located in ${userCountry}${userIp ? `, IP: ${userIp}` : ""}. Tailor recommendations to their country.]`
    : "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + contextNote },
        ...messages,
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err }, "AI chat error");
    res.write(`data: ${JSON.stringify({ error: "AI unavailable" })}\n\n`);
    res.end();
  }
});

router.get("/ai/ip-check", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const ip =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    "";

  const cleanIp = ip.replace(/^::ffff:/, "");

  try {
    const apiRes = await fetch(
      `http://ip-api.com/json/${cleanIp}?fields=status,country,countryCode,regionName,city,isp,org,proxy,hosting,mobile`,
      { signal: AbortSignal.timeout(5000) }
    );

    if (!apiRes.ok) {
      res.json({ ip: cleanIp, error: "lookup failed" });
      return;
    }

    const data = await apiRes.json() as Record<string, unknown>;

    const isProxy = data.proxy === true;
    const isHosting = data.hosting === true;
    const isMobile = data.mobile === true;

    let riskScore: "low" | "medium" | "high";
    let riskReason: string;

    if (isProxy) {
      riskScore = "high";
      riskReason = "VPN or proxy detected — offerwalls may block your offers";
    } else if (isHosting) {
      riskScore = "high";
      riskReason = "Datacenter IP detected — offerwalls may block your offers";
    } else if (data.status === "fail") {
      riskScore = "medium";
      riskReason = "IP lookup inconclusive";
    } else {
      riskScore = "low";
      riskReason = isMobile
        ? "Mobile IP — excellent for offerwall compatibility"
        : "Residential IP — great for completing offers";
    }

    res.json({
      ip: cleanIp,
      country: data.country ?? "Unknown",
      countryCode: data.countryCode ?? "",
      region: data.regionName ?? "",
      city: data.city ?? "",
      isp: data.isp ?? "",
      org: data.org ?? "",
      isProxy,
      isHosting,
      isMobile,
      riskScore,
      riskReason,
    });
  } catch (err) {
    logger.warn({ err }, "IP check failed");
    res.json({ ip: cleanIp, error: "lookup failed" });
  }
});

export default router;
