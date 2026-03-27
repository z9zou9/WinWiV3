import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import rateLimit from "express-rate-limit";
import { logger } from "./lib/logger";
import { authMiddleware } from "./middlewares/authMiddleware";
import { fraudMiddleware } from "./middlewares/fraudMiddleware";
import { banCheckMiddleware } from "./middlewares/banCheckMiddleware";
import router from "./routes";

const app: Express = express();

app.set("trust proxy", 1);

// Security headers
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
  }),
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

const ALLOWED_ORIGINS = [
  "https://winwi.site",
  /\.winwi\.site$/,
  /\.replit\.dev$/,
  /\.replit\.app$/,
  /\.spock\.replit\.dev$/,
];
app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const allowed = ALLOWED_ORIGINS.some((p) =>
      typeof p === "string" ? p === origin : p.test(origin),
    );
    callback(allowed ? null : new Error("Not allowed by CORS"), allowed);
  },
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Fallback raw body parser for postback endpoints where 3rd-party networks
// may send with wrong/missing Content-Type (e.g. text/plain instead of
// application/x-www-form-urlencoded). Reads raw body and tries to parse it.
app.use("/api/postback", express.text({ type: "*/*" }), (req: express.Request, _res: express.Response, next: express.NextFunction) => {
  if (typeof req.body === "string" && req.body.length > 0 && Object.keys(req.query).length === 0) {
    try {
      const parsed = Object.fromEntries(new URLSearchParams(req.body));
      if (Object.keys(parsed).length > 0) req.body = parsed;
    } catch {
      // ignore parse errors
    }
  }
  next();
});

// Rate limiter for postback endpoints — prevents spam from bad actors
const postbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, slow down" },
  skip: (req) => {
    // Allow higher volume from localhost/internal (e.g. tests)
    const ip = req.ip ?? "";
    return ip === "127.0.0.1" || ip === "::1" || ip.startsWith("10.") || ip.startsWith("172.");
  },
});

// Strict limiter for auth write endpoints only (login/register) — prevents brute force
// GET /api/auth/user is excluded because the app polls it frequently for session checks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts, try again later" },
  skip: (req) => req.method === "GET",
});

// General API limiter
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests" },
});

// Contact form limiter — prevents spam flooding
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many messages sent. Please try again later." },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many AI requests, please wait a moment" },
});

app.use("/api/postback", postbackLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/contact", contactLimiter);
app.use("/api/ai/chat", aiLimiter);
app.use("/api", generalLimiter);

app.use(authMiddleware);
app.use(fraudMiddleware);
app.use(banCheckMiddleware);

app.use("/api", router);

// Global error handler — catches any unhandled errors from routes
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err, method: req.method, url: req.url }, "Unhandled error");
  if (res.headersSent) return;
  res.status(500).json({ error: "Internal server error" });
});

export default app;
