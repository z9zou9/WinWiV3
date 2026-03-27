import { Link, useLocation } from "wouter";
import { Home, Gift, CreditCard, User, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useOfferwallOpen } from "@/contexts/OfferwallContext";

const NAV_ITEMS = [
  {
    label: "Home",     href: "/dashboard",   icon: Home,
    color: "#a855f7",  glow: "rgba(168,85,247,0.7)",
    dot: "from-violet-400 to-purple-500",
  },
  {
    label: "Earn",     href: "/offers",      icon: Gift,
    color: "#f97316",  glow: "rgba(249,115,22,0.7)",
    dot: "from-orange-400 to-red-500",
  },
  {
    label: "Cashout",  href: "/withdrawals", icon: CreditCard,
    color: "#10b981",  glow: "rgba(16,185,129,0.7)",
    dot: "from-emerald-400 to-green-500",
  },
  {
    label: "Activity", href: "/activity",    icon: Activity,
    color: "#f59e0b",  glow: "rgba(245,158,11,0.7)",
    dot: "from-amber-400 to-yellow-500",
  },
  {
    label: "Profile",  href: "/profile",     icon: User,
    color: "#3b82f6",  glow: "rgba(59,130,246,0.7)",
    dot: "from-blue-400 to-sky-500",
  },
];

const ONBOARDING_HREF: Record<string, string> = {
  earn: "/offers",
  cashout: "/withdrawals",
  profile: "/profile",
};

export function BottomNav({ onboardingSection }: { onboardingSection?: string }) {
  const [location] = useLocation();
  const { isOfferwallOpen } = useOfferwallOpen();
  const onboardingHref = onboardingSection ? ONBOARDING_HREF[onboardingSection] : undefined;

  return (
    <motion.div
      className="fixed bottom-4 left-4 right-4 z-50 lg:hidden"
      animate={isOfferwallOpen
        ? { y: 120, opacity: 0, pointerEvents: "none" }
        : { y: 0, opacity: 1, pointerEvents: "auto" }
      }
      transition={{ type: "spring", stiffness: 340, damping: 30 }}
    >
      <nav
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: "rgba(10,10,20,0.35)",
          backdropFilter: "blur(32px)",
          WebkitBackdropFilter: "blur(32px)",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.25), 0 1px 0 rgba(255,255,255,0.04) inset",
        }}
      >
        <div className="flex items-center justify-around px-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const isRouteActive =
              location === item.href ||
              (item.href !== "/dashboard" && location.startsWith(item.href));
            const isOnboardingActive = onboardingHref === item.href;
            const isActive = isRouteActive || isOnboardingActive;

            return (
              <Link
                key={item.href}
                href={item.href}
                data-onboarding={
                  item.href === "/offers" ? "earn"
                  : item.href === "/withdrawals" ? "cashout"
                  : item.href === "/profile" ? "profile"
                  : undefined
                }
                className="relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl min-w-[52px]"
              >
                {/* Active background pill */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-xl"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      style={{
                        background: `${item.color}18`,
                        border: `1px solid ${item.color}28`,
                      }}
                    />
                  )}
                </AnimatePresence>

                {/* Icon */}
                <motion.div
                  className="relative w-8 h-8 rounded-xl flex items-center justify-center z-10"
                  animate={{
                    scale: isActive ? 1.12 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 28 }}
                >
                  <item.icon
                    style={{
                      width: 16, height: 16,
                      color: isActive ? item.color : "hsl(var(--muted-foreground) / 0.65)",
                      filter: isActive ? `drop-shadow(0 0 6px ${item.color})` : "none",
                      transition: "color 0.2s, filter 0.2s",
                    }}
                  />
                </motion.div>

                {/* Label */}
                <motion.span
                  className="text-[9px] font-semibold relative z-10"
                  animate={{ color: isActive ? item.color : "hsl(var(--muted-foreground) / 0.55)" }}
                  transition={{ duration: 0.2 }}
                >
                  {item.label}
                </motion.span>

                {/* Sliding bottom dot */}
                <AnimatePresence>
                  {isActive && (
                    <motion.span
                      layoutId="nav-dot"
                      className={`absolute -bottom-0.5 w-4 h-0.5 rounded-full bg-gradient-to-r ${item.dot}`}
                      initial={{ opacity: 0, scaleX: 0 }}
                      animate={{ opacity: 1, scaleX: 1 }}
                      exit={{ opacity: 0, scaleX: 0 }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      style={{ boxShadow: `0 0 6px ${item.glow}` }}
                    />
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </div>
      </nav>
    </motion.div>
  );
}
