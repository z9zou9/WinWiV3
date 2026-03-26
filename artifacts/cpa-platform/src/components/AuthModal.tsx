import { useState, useRef } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocation } from "wouter";
import { WinWiLogo } from "./WinWiLogo";
import { markOnboardingPending } from "@/hooks/useOnboarding";

interface AuthModalProps {
  onClose: () => void;
  defaultTab?: "login" | "register";
}

export function AuthModal({ onClose, defaultTab = "login" }: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register">(defaultTab);
  const [dir, setDir] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const [, setLocation] = useLocation();

  function switchTab(next: "login" | "register") {
    if (next === tab) return;
    setDir(next === "register" ? 1 : -1);
    setTab(next);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (tab === "login") {
      const result = await login(email, password);
      if (result.error) { setError(result.error); }
      else { onClose(); setLocation("/dashboard"); }
    } else {
      const result = await register({ email, password, firstName, lastName });
      if (result.error) { setError(result.error); }
      else { markOnboardingPending(); onClose(); setLocation("/dashboard"); }
    }

    setLoading(false);
  }

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit:  (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-8 z-10 overflow-hidden"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ type: "spring", stiffness: 420, damping: 30 }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-8">
          <WinWiLogo size={46} />
          <span
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontWeight: 800,
              fontSize: "2.1rem",
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: "white",
            }}
          >Win<span style={{ color: "#22c55e" }}>Wi</span></span>
        </div>

        {/* Tab switcher */}
        <div className="flex rounded-xl bg-secondary/50 p-1 mb-6">
          {(["login", "register"] as const).map(t => (
            <motion.button
              key={t}
              onClick={() => switchTab(t)}
              whileTap={{ scale: 0.95 }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors relative ${
                tab === t ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === t && (
                <motion.div
                  layoutId="auth-tab-pill"
                  className="absolute inset-0 rounded-lg bg-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <span className="relative z-10">{t === "login" ? "Log In" : "Sign Up Free"}</span>
            </motion.button>
          ))}
        </div>

        {/* Animated form content */}
        <AnimatePresence mode="wait" custom={dir}>
          <motion.form
            key={tab}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18, ease: "easeInOut" }}
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            {tab === "register" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-muted-foreground">First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    placeholder="John"
                    className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    placeholder="Doe"
                    className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={tab === "register" ? "Min. 6 characters" : "Your password"}
                  required
                  className="w-full px-4 py-2.5 pr-10 rounded-xl bg-secondary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
                {error}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.96 }}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Please wait…" : tab === "login" ? "Log In" : "Create Account"}
            </motion.button>
          </motion.form>
        </AnimatePresence>

        <p className="text-center text-xs text-muted-foreground mt-6">
          {tab === "login" ? (
            <>Don't have an account?{" "}
              <button onClick={() => switchTab("register")} className="text-primary hover:underline font-medium">Sign up free</button>
            </>
          ) : (
            <>Already have an account?{" "}
              <button onClick={() => switchTab("login")} className="text-primary hover:underline font-medium">Log in</button>
            </>
          )}
        </p>
      </motion.div>
    </div>
  );
}

export function useAuthModal() {
  const [open, setOpen] = useState(false);
  const [defaultTab, setDefaultTab] = useState<"login" | "register">("login");

  const openLogin = () => { setDefaultTab("login"); setOpen(true); };
  const openRegister = () => { setDefaultTab("register"); setOpen(true); };
  const close = () => setOpen(false);

  return { open, defaultTab, openLogin, openRegister, close };
}
