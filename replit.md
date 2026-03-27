# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Project: WinWi - CPA Rewards Platform (winwi.site)

A full-featured CPA rewards platform where users complete offers (apps, games, surveys) to earn USD. Currency: $1 = 1,000 points. Withdrawals: Binance, CWallet, USDT TRC20/BEP20, PayPal, Visa Gift Card.

### Key Features
- Landing page with hero, features, and CTA
- User dashboard with balance overview and recent activity
- Offerwall tabs: AdTowall, Pixylabs, Offery, Playtime, Adswedmedia, Zadfly, FlexWall (future)
- Activity history (clicks + conversions)
- Withdrawals with minimums: Binance/CWallet $0.10, USDT TRC20 $1, BEP20 $5, PayPal $20, Visa $1
- Notifications system
- User profile management
- Admin panel: analytics charts, offer CRUD, withdrawal approvals, fraud monitoring
- CPA postback support: `GET /api/track/postback?click_id=<id>&status=completed`
- Anti-fraud: device fingerprint collision detection, private IP detection, risk scoring
- **WinWi AI**: Floating chat assistant powered by dual-model routing:
  - Llama 3.3 70B (via Groq) for fast/simple queries
  - Gemini 2.5 Flash for complex troubleshooting
  - IP card shown in chat empty state (Scamalytics integration)
  - Thumbs up/down feedback per message stored in `ai_feedback` table
  - Query pattern logging in `ai_patterns` table
  - Personalized with real user balance, earnings, country, device
  - **Per-user AI learning**: `ai_user_insights` table caches computed user profiles (top networks, success rate, preferred offer types, withdrawal habits, best earning day). Recomputed hourly. Injected as context so AI gives personalized recommendations based on each user's actual history.
  - Dedicated rate limiter: 15 AI chat requests/minute per user

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **Auth**: Replit OIDC (via `@workspace/replit-auth-web`)
- **Charts**: Recharts
- **Routing**: Wouter

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── cpa-platform/       # React frontend (EarnWave) - served at /
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # useAuth hook for Replit OIDC
├── scripts/                # Utility scripts
├── attached_assets/        # Project images and assets
├── pnpm-workspace.yaml     # pnpm workspace config
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/cpa-platform` (`@workspace/cpa-platform`)

React + Vite frontend. Served at `/`. Built with Tailwind CSS, shadcn/ui components, and Wouter routing.

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes:
- `src/routes/auth.ts` — Replit OIDC auth
- `src/routes/offers.ts` — Offer CRUD
- `src/routes/offerwall.ts` — Offerwall browsing
- `src/routes/users.ts` — User management
- `src/routes/withdrawals.ts` — Withdrawal requests
- `src/routes/notifications.ts` — User notifications
- `src/routes/tracking.ts` — CPA postback tracking
- `src/routes/admin.ts` — Admin panel
- `src/routes/contact.ts` — Contact form

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

- `src/schema/index.ts` — all table definitions
- `drizzle.config.ts` — Drizzle Kit config

Run `pnpm --filter @workspace/db run push` to sync schema.

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec + Orval codegen config.
Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/replit-auth-web` (`@workspace/replit-auth-web`)

React hook (`useAuth`) for Replit OIDC authentication flow.

---

## Config / Secrets

Sensitive secrets are stored in **environment variables** (Replit Secrets panel). Non-sensitive app settings are stored in the **Neon database** (`platform_settings` table).

### Sensitive secrets (env vars via `process.env`)
| Secret | Purpose |
|--------|---------|
| `NEON_DATABASE_URL` | Neon PostgreSQL connection string |
| `GROQ_API_KEY` | Groq inference for AI chat (Llama 3.3 70B) |
| `LLAMA_API_KEY` | Reserved for future LLM provider |
| `SCAMALYTICS_API_KEY` | IP risk scoring |
| `ADSWEDMEDIA_API_KEY` | Adswedmedia offerwall public key |
| `ADSWEDMEDIA_SECRET_KEY` | Adswedmedia offerwall secret |
| `ADTOWALL_API_KEY` | AdTowall HMAC postback verification |
| `ZADFLY_API_KEY` | Zadfly offerwall API key |
| `ZADFLY_SECRET_KEY` | Zadfly secret key |
| `PLAYTIME_SECRET_KEY` | Playtime postback signature verification |
| `FLEXWALL_API_KEY` | FlexWall offerwall API key |
| `POSTBACK_SECRET` | Generic postback verification secret |
| `SESSION_SECRET` | Express session signing (currently unused) |

### Non-sensitive app settings (Neon DB via `cfg()`)
Loaded at startup via `loadConfig()`. These are public IDs, not secrets:
- `ADTOWALL_WALL_ID` — Public wall ID for offerwall URL
- `OFFERY_APP_ID` — Offery public app ID
- `PIXYLABS_APP_ID` — Pixylabs public app ID
- `PLAYTIME_APP_ID` — Playtime public app ID
- `TASKWALL_APP_ID` — Taskwall public app ID
- `SCAMALYTICS_USER_ID` — Scamalytics public user ID

### Admin settings management
- `GET /api/admin/settings` — View all non-sensitive app settings
- `PUT /api/admin/settings` `{ key, value }` — Update a setting at runtime (no restart needed)

### Postback URLs (configure in each network's dashboard)
| Network | Postback URL |
|---------|-------------|
| Offery | `https://winwi.site/api/postback/offery` |
| Adswedmedia | `https://winwi.site/api/postback/adswedmedia` |
| AdTowall | `https://winwi.site/api/postback/adtowall` |
| Zadfly | `https://winwi.site/api/postback/zadfly` |
| Pixylabs | `https://winwi.site/api/postback/pixylabs` |
| Playtime | `https://winwi.site/api/postback/playtime` |

### Offerwall iframe / URL formats
| Network | URL format |
|---------|-----------|
| Offery | `https://offery.io/offerwall/4e6utbylzewrse1bxjsiexnh7b89yq/{USER_ID_NO_DASHES}` |
| Adswedmedia | `https://adswedmedia.com/offer/Sv4Kl7/{USER_ID}` |
| Playtime | `https://web.playtimeads.com/index.php?app_id={PLAYTIME_APP_ID}&user_id={USER_ID}` |
| AdTowall | `https://adtowall.com/{WALL_ID}/{USER_ID}` |
| Zadfly | Configured via Zadfly publisher dashboard |
