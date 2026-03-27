import { Link, useLocation } from "wouter";
import {
  Home, Gift, Activity, CreditCard, User, Bell,
  ShieldAlert, Users, Briefcase, LineChart, ListOrdered,
  LogOut, ScrollText, BarChart3, MessageSquare, Percent, Globe, Coins,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { WinWiLogo } from "../WinWiLogo";

/* ── Themed nav items ─────────────────────────────────────────── */
const NAV_ITEMS = [
  {
    label: "Dashboard", href: "/dashboard", icon: Home,
    color: "#a855f7", glow: "rgba(168,85,247,0.55)",
    grad: "from-violet-500/15 to-purple-500/5",
    bar: "from-violet-400 to-purple-500",
    badge: null,
  },
  {
    label: "Earn", href: "/offers", icon: Gift,
    color: "#f97316", glow: "rgba(249,115,22,0.55)",
    grad: "from-orange-500/15 to-red-500/5",
    bar: "from-orange-400 to-red-500",
    badge: "🔥",
  },
  {
    label: "Activity", href: "/activity", icon: Activity,
    color: "#f59e0b", glow: "rgba(245,158,11,0.55)",
    grad: "from-amber-500/15 to-yellow-500/5",
    bar: "from-amber-400 to-yellow-500",
    badge: "⚡",
  },
  {
    label: "Cashout", href: "/withdrawals", icon: CreditCard,
    color: "#10b981", glow: "rgba(16,185,129,0.55)",
    grad: "from-emerald-500/15 to-green-500/5",
    bar: "from-emerald-400 to-green-500",
    badge: "💸",
  },
];

const PERSONAL_ITEMS = [
  {
    label: "Profile", href: "/profile", icon: User,
    color: "#3b82f6", glow: "rgba(59,130,246,0.55)",
    grad: "from-blue-500/15 to-sky-500/5",
    bar: "from-blue-400 to-sky-500",
    badge: null,
  },
  {
    label: "Notifications", href: "/notifications", icon: Bell,
    color: "#8b5cf6", glow: "rgba(139,92,246,0.55)",
    grad: "from-violet-500/15 to-indigo-500/5",
    bar: "from-violet-400 to-indigo-500",
    badge: null,
  },
];

const ADMIN_ITEMS = [
  { label: "Overview",      href: "/admin",              icon: LineChart      },
  { label: "Users",         href: "/admin/users",        icon: Users          },
  { label: "Offers",        href: "/admin/offers",       icon: Briefcase      },
  { label: "Withdrawals",   href: "/admin/withdrawals",  icon: ListOrdered    },
  { label: "Conversions",   href: "/admin/conversions",  icon: Activity       },
  { label: "Fraud Monitor", href: "/admin/fraud",        icon: ShieldAlert    },
  { label: "Traffic",       href: "/admin/traffic",      icon: BarChart3      },
  { label: "Messages",      href: "/admin/messages",     icon: MessageSquare  },
  { label: "System Logs",   href: "/admin/logs",         icon: ScrollText     },
  { label: "Offerwall Rates", href: "/admin/offerwall-rates", icon: Percent    },
  { label: "Networks",       href: "/admin/networks",        icon: Globe       },
  { label: "Send Points",   href: "/admin/send-points",     icon: Coins       },
];

type ThemedItem = (typeof NAV_ITEMS)[number];
type PlainItem  = (typeof ADMIN_ITEMS)[number];

/* ── Themed link (main + personal nav) ───────────────────────── */
function ThemedLink({ item, location }: { item: ThemedItem; location: string }) {
  const isActive =
    location === item.href ||
    (item.href !== "/dashboard" && location.startsWith(item.href));

  return (
    <Link
      href={item.href}
      className="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 overflow-hidden"
      style={{
        background: isActive ? undefined : "transparent",
      }}
    >
      {/* Active gradient fill */}
      {isActive && (
        <span
          className={`absolute inset-0 rounded-xl bg-gradient-to-r ${item.grad} opacity-100`}
          aria-hidden
        />
      )}
      {/* Hover fill */}
      <span
        className={`absolute inset-0 rounded-xl bg-gradient-to-r ${item.grad} opacity-0 group-hover:opacity-60 transition-opacity duration-200`}
        aria-hidden
      />

      {/* Themed left bar */}
      {isActive && (
        <span
          className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 rounded-r-full bg-gradient-to-b ${item.bar}`}
          style={{ boxShadow: `0 0 12px ${item.glow}` }}
          aria-hidden
        />
      )}

      {/* Icon */}
      <span
        className="relative z-10 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200"
        style={{
          background: isActive ? `${item.color}20` : "transparent",
          border: isActive ? `1px solid ${item.color}30` : "1px solid transparent",
          boxShadow: isActive ? `0 0 16px ${item.glow}` : "none",
        }}
      >
        <item.icon
          className="w-4.5 h-4.5"
          style={{
            width: 18, height: 18,
            color: isActive ? item.color : "hsl(var(--muted-foreground))",
            filter: isActive ? `drop-shadow(0 0 6px ${item.color})` : "none",
            transition: "all 0.2s",
          }}
        />
      </span>

      {/* Label + badge */}
      <span className="relative z-10 flex items-center gap-2 flex-1 min-w-0">
        <span
          className="font-medium text-sm truncate transition-colors duration-200"
          style={{ color: isActive ? item.color : undefined }}
        >
          {item.label}
        </span>
        {item.badge && (
          <span
            className="text-[10px] leading-none opacity-70 group-hover:opacity-100 transition-opacity"
          >
            {item.badge}
          </span>
        )}
      </span>

      {/* Right glow orb on active */}
      {isActive && (
        <span
          className="absolute right-2 w-6 h-6 rounded-full blur-xl pointer-events-none"
          style={{ background: item.color, opacity: 0.35 }}
          aria-hidden
        />
      )}
    </Link>
  );
}

/* ── Plain link (admin nav) ───────────────────────────────────── */
function PlainLink({ item, location }: { item: PlainItem; location: string }) {
  const isActive =
    location === item.href ||
    (item.href !== "/admin" && location.startsWith(item.href + "/"));
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all duration-150 ${
        isActive
          ? "bg-accent/10 text-accent font-medium"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      }`}
    >
      <item.icon className="w-4 h-4 shrink-0" />
      {item.label}
    </Link>
  );
}

/* ── Sidebar ──────────────────────────────────────────────────── */
export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <>
      <style>{`
        @keyframes sidebarGlow {
          0%,100% { opacity: 0.4; }
          50%      { opacity: 0.7; }
        }
        .sidebar-edge-glow {
          animation: sidebarGlow 4s ease-in-out infinite;
        }
      `}</style>

      <aside className="fixed left-0 top-0 z-40 h-screen w-64 hidden lg:flex flex-col"
        style={{
          background: "hsl(var(--card) / 0.6)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          borderRight: "1px solid hsl(var(--border))",
        }}
      >
        {/* Subtle animated glow line on right edge */}
        <span
          className="sidebar-edge-glow pointer-events-none absolute right-0 top-1/4 w-px h-1/2 rounded-full"
          style={{ background: "linear-gradient(to bottom, transparent, hsl(var(--primary) / 0.6), transparent)" }}
        />

        {/* Logo */}
        <div className="px-4 py-5 flex items-center gap-2.5">
          <WinWiLogo size={46} />
          <span
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontWeight: 800,
              fontSize: "1.85rem",
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: "white",
            }}
          >
            Win<span style={{ color: "#22c55e" }}>Wi</span>
          </span>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6 scrollbar-hide">
          {/* Main */}
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.12em]">
              Navigate
            </p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.map(item => (
                <li
                  key={item.href}
                  data-onboarding={
                    item.href === "/offers" ? "earn"
                    : item.href === "/withdrawals" ? "cashout"
                    : undefined
                  }
                >
                  <ThemedLink item={item} location={location} />
                </li>
              ))}
            </ul>
          </div>

          {/* Personal */}
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.12em]">
              Personal
            </p>
            <ul className="space-y-0.5">
              {PERSONAL_ITEMS.map(item => (
                <li key={item.href} data-onboarding={item.href === "/profile" ? "profile" : undefined}>
                  <ThemedLink item={item} location={location} />
                </li>
              ))}
            </ul>
          </div>

          {/* Admin */}
          {user?.isAdmin && (
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold text-accent/70 uppercase tracking-[0.12em] flex items-center gap-1.5">
                <ShieldAlert className="w-3 h-3" /> Admin
              </p>
              <ul className="space-y-0.5">
                {ADMIN_ITEMS.map(item => (
                  <li key={item.href}>
                    <PlainLink item={item} location={location} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User card + logout */}
        <div className="p-3 border-t border-border/50">
          <div
            className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1"
            style={{ background: "hsl(var(--secondary) / 0.5)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
              style={{
                background: "hsl(var(--primary) / 0.2)",
                color: "hsl(var(--primary))",
                border: "1px solid hsl(var(--primary) / 0.3)",
              }}
            >
              {user?.firstName?.[0] || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user?.firstName || "User"}</p>
              <p className="text-[11px] text-muted-foreground truncate">{user?.email || ""}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200 text-sm"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
