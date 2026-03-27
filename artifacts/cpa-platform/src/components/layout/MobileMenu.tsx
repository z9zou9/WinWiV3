import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Home, Gift, CreditCard, User, Activity, X,
  LineChart, Users, Briefcase, ListOrdered, ShieldAlert,
  BarChart3, MessageSquare, ScrollText, Percent, Globe, Coins,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Home,
    color: "#a855f7",
    gradient: "from-violet-600/20 via-purple-500/10 to-transparent",
    glow: "rgba(168,85,247,0.6)",
    particleColor: "#c084fc",
    emoji: "✦",
    tag: "Home",
    tagColor: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  },
  {
    label: "Earn Offers",
    href: "/offers",
    icon: Gift,
    color: "#f97316",
    gradient: "from-orange-500/20 via-red-500/10 to-transparent",
    glow: "rgba(249,115,22,0.6)",
    particleColor: "#fb923c",
    emoji: "🔥",
    tag: "Hot",
    tagColor: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  },
  {
    label: "Cashout",
    href: "/withdrawals",
    icon: CreditCard,
    color: "#10b981",
    gradient: "from-emerald-500/20 via-green-500/10 to-transparent",
    glow: "rgba(16,185,129,0.6)",
    particleColor: "#34d399",
    emoji: "💸",
    tag: "Instant",
    tagColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  {
    label: "Activity",
    href: "/activity",
    icon: Activity,
    color: "#f59e0b",
    gradient: "from-amber-500/20 via-yellow-500/10 to-transparent",
    glow: "rgba(245,158,11,0.6)",
    particleColor: "#fbbf24",
    emoji: "⚡",
    tag: "Live",
    tagColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  {
    label: "Profile",
    href: "/profile",
    icon: User,
    color: "#3b82f6",
    gradient: "from-blue-500/20 via-sky-500/10 to-transparent",
    glow: "rgba(59,130,246,0.6)",
    particleColor: "#60a5fa",
    emoji: "◈",
    tag: "You",
    tagColor: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  },
];

const ADMIN_ITEMS = [
  { label: "Overview",        href: "/admin",                  icon: LineChart    },
  { label: "Users",           href: "/admin/users",            icon: Users        },
  { label: "Offers",          href: "/admin/offers",           icon: Briefcase    },
  { label: "Withdrawals",     href: "/admin/withdrawals",      icon: ListOrdered  },
  { label: "Conversions",     href: "/admin/conversions",      icon: Activity     },
  { label: "Fraud Monitor",   href: "/admin/fraud",            icon: ShieldAlert  },
  { label: "Traffic",         href: "/admin/traffic",          icon: BarChart3    },
  { label: "Messages",        href: "/admin/messages",         icon: MessageSquare},
  { label: "System Logs",     href: "/admin/logs",             icon: ScrollText   },
  { label: "Offerwall Rates", href: "/admin/offerwall-rates",  icon: Percent      },
  { label: "Networks",        href: "/admin/networks",         icon: Globe        },
  { label: "Send Points",    href: "/admin/send-points",      icon: Coins        },
];

function Particle({ color, index }: { color: string; index: number }) {
  const size = 3 + (index % 3);
  const duration = 2 + (index * 0.4) % 2;
  const delay = (index * 0.3) % 1.5;
  const left = 10 + (index * 17) % 70;
  return (
    <span
      style={{
        position: "absolute",
        left: `${left}%`,
        bottom: "10%",
        width: size,
        height: size,
        borderRadius: "50%",
        background: color,
        opacity: 0,
        animation: `floatUp ${duration}s ease-in ${delay}s infinite`,
        pointerEvents: "none",
      }}
    />
  );
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const [location] = useLocation();
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (open) {
      setAnimating(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setVisible(false);
      const t = setTimeout(() => setAnimating(false), 400);
      return () => clearTimeout(t);
    }
  }, [open]);

  if (!animating) return null;

  return (
    <>
      <style>{`
        @keyframes floatUp {
          0%   { transform: translateY(0) scale(1);   opacity: 0.8; }
          80%  { transform: translateY(-40px) scale(0.6); opacity: 0.3; }
          100% { transform: translateY(-55px) scale(0);   opacity: 0; }
        }
        @keyframes fireDance {
          0%,100% { transform: scaleY(1)   skewX(0deg);  }
          25%      { transform: scaleY(1.1) skewX(-3deg); }
          75%      { transform: scaleY(0.9) skewX(3deg);  }
        }
        @keyframes pulseGlow {
          0%,100% { opacity: 0.4; transform: scale(1);   }
          50%      { opacity: 0.9; transform: scale(1.08); }
        }
        @keyframes slideInItem {
          from { opacity: 0; transform: translateX(-28px); }
          to   { opacity: 1; transform: translateX(0);     }
        }
        @keyframes overlayIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes panelIn {
          from { opacity: 0; transform: translateY(-12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)     scale(1);    }
        }
        .menu-overlay  { animation: overlayIn 0.25s ease forwards; }
        .menu-panel    { animation: panelIn   0.3s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .menu-item-0   { animation: slideInItem 0.35s ease 0.05s both; }
        .menu-item-1   { animation: slideInItem 0.35s ease 0.12s both; }
        .menu-item-2   { animation: slideInItem 0.35s ease 0.19s both; }
        .menu-item-3   { animation: slideInItem 0.35s ease 0.26s both; }
        .menu-item-4   { animation: slideInItem 0.35s ease 0.33s both; }
      `}</style>

      {/* Backdrop */}
      <div
        className="menu-overlay fixed inset-0 z-40 lg:hidden"
        style={{
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          opacity: visible ? 1 : 0,
          transition: "opacity 0.3s ease",
        }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="menu-panel fixed top-14 left-3 right-3 z-50 lg:hidden rounded-3xl overflow-hidden overflow-y-auto"
        style={{
          maxHeight: "calc(100vh - 80px)",
          background: "rgba(13,17,30,0.92)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
          opacity: visible ? 1 : 0,
          transition: "opacity 0.3s ease",
        }}
      >
        {/* Header row */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <span className="font-display font-bold text-sm text-white/60 uppercase tracking-widest">Menu</span>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all"
            style={{ background: "rgba(255,255,255,0.06)" }}
          >
            <X className="w-4 h-4 text-white/50" />
          </button>
        </div>

        {/* Nav Items */}
        <div className="p-3 flex flex-col gap-2">
          {NAV_ITEMS.map((item, i) => {
            const isActive =
              location === item.href ||
              (item.href !== "/dashboard" && location.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`menu-item-${i} relative flex items-center gap-4 px-4 py-3.5 rounded-2xl overflow-hidden transition-transform duration-150 active:scale-[0.97]`}
                style={{
                  background: isActive
                    ? `linear-gradient(135deg, ${item.color}22 0%, ${item.color}08 100%)`
                    : "rgba(255,255,255,0.03)",
                  border: isActive
                    ? `1px solid ${item.color}40`
                    : "1px solid rgba(255,255,255,0.04)",
                }}
              >
                {/* Ambient glow blob */}
                <span
                  style={{
                    position: "absolute",
                    right: -20,
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: 80,
                    height: 80,
                    borderRadius: "50%",
                    background: item.color,
                    opacity: isActive ? 0.12 : 0.05,
                    filter: "blur(24px)",
                    animation: `pulseGlow 2.5s ease-in-out ${i * 0.4}s infinite`,
                    pointerEvents: "none",
                  }}
                />

                {/* Particles (only active or fire for Earn) */}
                {(isActive || item.href === "/offers") && [0,1,2,3,4].map(p => (
                  <Particle key={p} color={item.particleColor} index={p + i} />
                ))}

                {/* Icon circle */}
                <div
                  className="relative w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: `${item.color}18`,
                    border: `1px solid ${item.color}30`,
                    boxShadow: isActive ? `0 0 18px ${item.glow}` : "none",
                  }}
                >
                  {/* Fire flicker for Earn Offers */}
                  {item.href === "/offers" && (
                    <span
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "inherit",
                        background: `linear-gradient(to top, ${item.color}40, transparent)`,
                        animation: "fireDance 1s ease-in-out infinite",
                      }}
                    />
                  )}
                  <item.icon
                    className="w-5 h-5 relative z-10"
                    style={{ color: item.color }}
                  />
                </div>

                {/* Label */}
                <div className="flex-1 min-w-0">
                  <p
                    className="font-display font-bold text-[15px] leading-tight"
                    style={{ color: isActive ? item.color : "rgba(255,255,255,0.85)" }}
                  >
                    {item.label}
                  </p>
                  <p className="text-[11px] text-white/35 mt-0.5">{item.emoji} {item.tag}</p>
                </div>

                {/* Active indicator */}
                {isActive && (
                  <div
                    className="w-1.5 h-8 rounded-full shrink-0"
                    style={{
                      background: `linear-gradient(to bottom, ${item.color}, ${item.color}40)`,
                      boxShadow: `0 0 10px ${item.color}`,
                    }}
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Admin Section */}
        {user?.isAdmin && (
          <div className="px-3 pb-3">
            <div className="flex items-center gap-2 px-2 py-2 mb-2">
              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
              <span className="text-[10px] font-bold text-red-400/70 uppercase tracking-widest">Admin Panel</span>
            </div>
            <div className="flex flex-col gap-1">
              {ADMIN_ITEMS.map((item) => {
                const isActive =
                  location === item.href ||
                  (item.href !== "/admin" && location.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all active:scale-[0.97]"
                    style={{
                      background: isActive ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.03)",
                      border: isActive ? "1px solid rgba(239,68,68,0.3)" : "1px solid rgba(255,255,255,0.04)",
                      color: isActive ? "#f87171" : "rgba(255,255,255,0.6)",
                    }}
                  >
                    <item.icon className="w-4 h-4 shrink-0" style={{ color: isActive ? "#f87171" : "rgba(255,255,255,0.4)" }} />
                    <span className="text-sm font-medium">{item.label}</span>
                    {isActive && (
                      <div className="ml-auto w-1.5 h-5 rounded-full bg-red-400" style={{ boxShadow: "0 0 8px rgba(239,68,68,0.6)" }} />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="h-2" />
      </div>
    </>
  );
}
