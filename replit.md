# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Project: EarnWave - CPA Rewards Platform

A full-featured CPA rewards platform (similar to Freecash.com) where users complete offers (apps, games, surveys) to earn money. Users can withdraw earnings via PayPal or Crypto (USDT TRC20/BEP20).

### Key Features
- Landing page with hero, features, and CTA
- User dashboard with balance overview and recent activity
- Offerwall with categories (games, surveys, apps, finance) and click tracking
- Activity history (clicks + conversions)
- Withdrawals (PayPal, Crypto USDT) with $5 minimum
- Notifications system
- User profile management
- Admin panel: analytics charts, offer CRUD, withdrawal approvals, fraud monitoring
- CPA postback support: `GET /api/track/postback?click_id=<id>&status=completed`
- Anti-fraud: device fingerprint collision detection, private IP detection, risk scoring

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

## Required Secrets (Re-add these when moving to a new Replit account)

All secrets are set via Replit Secrets panel. These must be added before the app works.

### Core
| Secret | Value / Where to find it |
|--------|--------------------------|
| `NEON_DATABASE_URL` | Neon PostgreSQL connection string (from neon.tech dashboard) |
| `SESSION_SECRET` | Any random 32+ character string |

### Offerwall Networks
| Secret | Value |
|--------|-------|
| `OFFERY_APP_ID` | `4e6utbylzewrse1bxjsiexnh7b89yq` |
| `ADSWEDMEDIA_API_KEY` | `Sv4Kl7` (Public Key) |
| `ADSWEDMEDIA_SECRET_KEY` | `Qq9Yt5Wx1Ho3Ho3` (Secret Key) |
| `ADTOWALL_API_KEY` | The long alphanumeric API key from AdToWall dashboard (e.g. `TmSH7RRRHCE2rRrhqhbAQ`) — used for HMAC postback verification |
| `ADTOWALL_WALL_ID` | The short numeric Wall ID from AdToWall dashboard (e.g. `7743`) — used to build the offerwall URL: `adtowall.com/{WALL_ID}/{USER_ID}` ⚠️ Do NOT put the API key here |
| `ZADFLY_API_KEY` | `1YMzBIfBbG1DmLCmCMJx` |
| `PIXYLABS_APP_ID` | `e8471bb8-b345-405b-943a-a7cdc25a1d28` |
| `PLAYTIME_APP_ID` | From Playtime Ads dashboard |
| `PLAYTIME_SECRET_KEY` | `CWJD2E3DF6O9T0K1QK730J5BWDHIOO` |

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
