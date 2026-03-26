import { useState } from "react";
import { Link } from "wouter";
import { Bell, Wallet, Sun, Moon, Menu } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useGetMyBalance, useListMyNotifications } from "@workspace/api-client-react";
import { useTheme } from "@/lib/theme";
import { MobileMenu } from "./MobileMenu";

export function Header() {
  const { user } = useAuth();
  const { data: balanceData } = useGetMyBalance();
  const { data: notifData } = useListMyNotifications({ unread: true });
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const balance = balanceData?.balance || 0;
  const unreadCount = notifData?.unreadCount || 0;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 sm:px-6 backdrop-blur-md lg:ml-64">
        <div className="flex items-center gap-3">
          {/* Hamburger — mobile only */}
          <button
            className="lg:hidden p-2 -ml-1 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-all duration-200"
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Open menu"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>

          <h1 className="font-display font-semibold text-base hidden sm:block text-foreground/80">
            Welcome back, <span className="text-foreground">{user?.firstName || 'User'}</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Balance */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/50 rounded-full border border-border">
            <Wallet className="w-3.5 h-3.5 text-primary" />
            <span className="font-bold text-sm text-foreground">${balance.toFixed(2)}</span>
          </div>

          {/* Notifications */}
          <Link href="/notifications" className="relative p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border-2 border-background" />
            )}
          </Link>

          {/* Dark / Light toggle */}
          <button
            onClick={toggle}
            className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-all duration-300"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Avatar */}
          <Link href="/profile" className="hidden sm:block">
            {user?.profileImageUrl ? (
              <img src={user.profileImageUrl} alt="Profile" className="w-8 h-8 rounded-full ring-2 ring-border hover:ring-primary transition-all object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm ring-2 ring-border hover:ring-primary transition-all">
                {user?.firstName?.[0] || 'U'}
              </div>
            )}
          </Link>
        </div>
      </header>

      {/* Animated mobile nav */}
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
