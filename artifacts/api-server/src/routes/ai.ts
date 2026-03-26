import { Router, type Request, type Response } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { logger } from "../lib/logger.js";

const router = Router();

const SYSTEM_PROMPT = `You are WinWi, a smart AI assistant for WinWi (winwi.site) — a CPA rewards platform where users complete offers to earn real money. Your personality is friendly, motivating, sharp, and helpful. Keep answers concise and practical — users are here to earn, not read essays.

## Platform Overview
WinWi is like Freecash. Users earn USD by completing offers from offerwalls (surveys, app installs, games, sign-ups). Balance is withdrawable via PayPal, crypto, gift cards. $1 = 1000 points.

## Available Offerwalls
1. **AdToWall** — Large variety, works globally. Great for games and surveys.
2. **Offery** — High-paying surveys & app trials. Best for US, UK, Canada, Australia.
3. **Adswedmedia** — Premium brand campaigns, download offers. Good globally.
4. **Playtime** — Play mobile games to earn. Works worldwide, easiest for beginners.
5. **Zadfly** — Survey-heavy. Best for Europe and North America.
6. **Pixylabs** — Creative offers and brand campaigns. Many countries.
7. **FlexWall** — High-payout flexible offers. Best for experienced earners.

## Offer Completion Tips
- Read ALL requirements before starting — "reach level 10" means exactly that
- Use a clean residential IP — NO VPN/proxy (offerwalls detect and block)
- Complete mobile game offers on your actual phone
- Fresh app installs work better (uninstall and reinstall if needed)
- Wait 24-48h before reporting uncredited offers
- Surveys: answer honestly, don't rush, match your profile

## Country Recommendations
- **US/UK/CA/AU**: All walls work. Offery + Zadfly for surveys (highest rates).
- **Europe (DE/FR/NL/SE)**: AdToWall, Zadfly, Adswedmedia.
- **Brazil/Mexico/LatAm**: Playtime games + AdToWall. Survey rates are lower.
- **Southeast Asia (PH/ID/VN/MY)**: Playtime (best), AdToWall. Surveys limited.
- **Middle East (SA/AE)**: AdToWall, Playtime. Some walls limited.
- **Africa**: Playtime is most accessible.

## IP & VPN Warning
If a user has a HIGH RISK IP score: strongly advise them to disable VPN/proxy before completing any offer. VPN = offers blocked or credits denied. This is the #1 reason offers fail.

## Common Problems
- Not credited → wait 24-48h, verify requirements were met exactly
- No offers → VPN detected or country has low inventory for that wall
- Offer won't load → refresh, try different browser or device
- Low payout offers → try a higher-paying wall for your country

Format responses with bullet points when listing things. Be direct and practical. Never over-promise earnings. End with an encouraging nudge when appropriate.`;

router.post("/ai/chat", async (req: Request, res: Response) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { messages, userCountry, userRisk } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    userCountry?: string;
    userRisk?: string;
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
    ? `\n[User context: Country = ${userCountry}${userRisk ? `, IP risk = ${userRisk}` : ""}. Tailor your offer recommendations to this country.]`
    : "";

  const systemWithContext = SYSTEM_PROMPT + contextNote;

  try {
    const geminiMessages = messages.map(m => ({
      role: m.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: m.content }],
    }));

    const stream = await ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: [
        { role: "user", parts: [{ text: systemWithContext }] },
        { role: "model", parts: [{ text: "Understood! I'm WinWi AI, ready to help you maximize your earnings." }] },
        ...geminiMessages,
      ],
      config: { maxOutputTokens: 8192 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    logger.error({ err }, "AI chat error");
    res.write(`data: ${JSON.stringify({ error: "AI unavailable, please try again." })}\n\n`);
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

    if (isProxy || isHosting) {
      riskScore = "high";
      riskReason = isProxy
        ? "VPN or proxy detected — disable it before completing offers"
        : "Datacenter/server IP — offerwalls may block your earnings";
    } else if (data.status === "fail") {
      riskScore = "medium";
      riskReason = "Could not determine IP type — proceed with caution";
    } else {
      riskScore = "low";
      riskReason = isMobile
        ? "Mobile IP — great for offer completion"
        : "Residential IP — perfect for completing offers";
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
