import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Wallet, ChevronRight, X, Sparkles, Gift, TrendingUp, DollarSign } from "lucide-react";
import { useLocation } from "wouter";
import { WinWiLogo } from "./WinWiLogo";

// ── Fire particle ────────────────────────────────────────────────────────────
function FireParticle({ x, delay, color }: { x: number; delay: number; color: string }) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{ left: x, bottom: 0, width: 6, height: 6, background: color, filter: "blur(1.5px)" }}
      initial={{ opacity: 0, y: 0, scale: 0.5 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y: [-4, -28 - Math.random() * 16],
        x: [0, (Math.random() - 0.5) * 20],
        scale: [0.5, 1, 0.6, 0],
      }}
      transition={{ duration: 0.9 + Math.random() * 0.4, delay, repeat: Infinity, repeatDelay: Math.random() * 0.3 }}
    />
  );
}

function FireEffect({ show }: { show: boolean }) {
  const colors = ["#ff4500", "#ff6a00", "#ffb347", "#ff8c00", "#ffd700"];
  const particles = Array.from({ length: 14 }, (_, i) => ({
    x: 4 + Math.random() * 80,
    delay: i * 0.07,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="absolute inset-0 overflow-visible pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {particles.map((p, i) => (
            <FireParticle key={i} x={p.x} delay={p.delay} color={p.color} />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Confetti sparkle ─────────────────────────────────────────────────────────
function Confetti() {
  const items = Array.from({ length: 28 }, (_, i) => ({
    x: Math.random() * 100,
    delay: Math.random() * 0.8,
    color: ["#22c55e", "#a855f7", "#f59e0b", "#60a5fa", "#f87171", "#34d399"][i % 6],
    size: 4 + Math.random() * 6,
    dur: 1.8 + Math.random() * 1.2,
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {items.map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-sm"
          style={{ left: `${c.x}%`, top: -10, width: c.size, height: c.size, background: c.color }}
          initial={{ y: 0, opacity: 0, rotate: 0, scale: 0 }}
          animate={{ y: "100vh", opacity: [0, 1, 1, 0], rotate: 360 * 3, scale: [0, 1, 1, 0.5] }}
          transition={{ duration: c.dur, delay: c.delay, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

// ── Progress dots ─────────────────────────────────────────────────────────────
function ProgressDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }, (_, i) => (
        <motion.div
          key={i}
          className="rounded-full"
          animate={{
            width: i === step ? 24 : 8,
            background: i === step ? "#22c55e" : "rgba(255,255,255,0.20)",
          }}
          style={{ height: 8 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

// ── Coin / money particle ─────────────────────────────────────────────────────
function CoinParticle({ x, delay }: { x: number; delay: number }) {
  const symbols = ["$", "💵", "$"];
  const sym = symbols[Math.floor(Math.random() * symbols.length)];
  return (
    <motion.div
      className="absolute text-[11px] font-black pointer-events-none select-none"
      style={{ left: x, bottom: 0, color: "#22c55e", textShadow: "0 0 8px rgba(34,197,94,0.9)", lineHeight: 1 }}
      initial={{ opacity: 0, y: 0, scale: 0.5 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y: [-4, -36 - Math.random() * 18],
        x: [0, (Math.random() - 0.5) * 24],
        scale: [0.5, 1.1, 0.7, 0],
        rotate: [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * -30],
      }}
      transition={{ duration: 1.1 + Math.random() * 0.5, delay, repeat: Infinity, repeatDelay: Math.random() * 0.4 }}
    >
      {sym}
    </motion.div>
  );
}

function CoinEffect({ show }: { show: boolean }) {
  const particles = Array.from({ length: 10 }, (_, i) => ({
    x: 6 + Math.random() * 78,
    delay: i * 0.1,
  }));
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="absolute inset-0 overflow-visible pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {particles.map((p, i) => (
            <CoinParticle key={i} x={p.x} delay={p.delay} />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Generic nav-item highlight ────────────────────────────────────────────────
function NavHighlight({ targetEl, type }: { targetEl: Element | null; type: "earn" | "cashout" }) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!targetEl) return;
    const update = () => setRect(targetEl.getBoundingClientRect());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [targetEl]);

  if (!rect) return null;

  const ringColor = type === "earn" ? "#f97316" : "#22c55e";
  const glowRgba  = type === "earn" ? "rgba(249,115,22,0.7)" : "rgba(34,197,94,0.7)";
  const glowFade  = type === "earn" ? "rgba(249,115,22,0)"   : "rgba(34,197,94,0)";

  return (
    <motion.div
      className="fixed pointer-events-none"
      style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12, zIndex: 150 }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Glow ring */}
      <motion.div
        className="absolute inset-0 rounded-2xl"
        style={{ border: `2.5px solid ${ringColor}`, boxShadow: `0 0 0 0 ${glowRgba}` }}
        animate={{ boxShadow: [`0 0 0 0 ${glowRgba}`, `0 0 0 14px ${glowFade}`, `0 0 0 0 ${glowRgba}`] }}
        transition={{ duration: 1.4, repeat: Infinity }}
      />
      {/* Shimmer fill */}
      <motion.div
        className="absolute inset-0 rounded-2xl"
        style={{ background: `${ringColor}14` }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.4, repeat: Infinity }}
      />
      {/* Particles above */}
      <div className="absolute -top-8 inset-x-0 h-12">
        {type === "earn" ? <FireEffect show /> : <CoinEffect show />}
      </div>
    </motion.div>
  );
}

// ── Tooltip arrow card ────────────────────────────────────────────────────────
function TooltipCard({
  rect, step, onNext, onSkip,
}: { rect: DOMRect | null; step: 1 | 2; onNext: () => void; onSkip: () => void }) {
  const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;

  let style: React.CSSProperties = {};

  if (rect && isDesktop) {
    style = {
      position: "fixed",
      top: rect.top + rect.height / 2 - 80,
      left: rect.right + 20,
      zIndex: 160,
      width: 280,
    };
  } else {
    // Mobile: anchor left & right to avoid any transform conflict
    style = {
      position: "fixed",
      bottom: 110,
      left: 16,
      right: 16,
      zIndex: 160,
    };
  }

  return (
    <motion.div
      style={style}
      initial={{ opacity: 0, scale: 0.88, y: isDesktop ? 0 : 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.88 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
    >
      {/* Left arrow (desktop) */}
      {rect && isDesktop && (
        <div
          className="absolute -left-2.5 top-10 w-0 h-0"
          style={{ borderTop: "8px solid transparent", borderBottom: "8px solid transparent", borderRight: "10px solid rgba(20,20,30,0.97)" }}
        />
      )}
      <div
        className="rounded-3xl p-5 shadow-2xl space-y-4"
        style={{ background: "rgba(12,14,24,0.97)", border: "1.5px solid rgba(34,197,94,0.40)", backdropFilter: "blur(20px)" }}
      >
        <div className="flex items-center gap-2">
          {step === 1 ? <Flame className="w-5 h-5 text-orange-400" /> : <Wallet className="w-5 h-5 text-primary" />}
          <p className="font-display font-bold text-white text-base">
            {step === 1 ? "Start earning here 🔥" : "Cash out anytime 💸"}
          </p>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {step === 1
            ? "Tap \"Earn\" to open the offerwall. Complete offers — play games, test apps, fill surveys — and your balance grows in real time."
            : "The moment you hit $5, head to Cashout and withdraw to PayPal, Crypto, Visa Gift Card, and more. No waiting."}
        </p>
        <div className="flex items-center justify-between pt-1">
          <button onClick={onSkip} className="text-xs text-muted-foreground hover:text-white transition-colors">Skip tour</button>
          <motion.button
            onClick={onNext}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-black"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 0 16px rgba(34,197,94,0.40)" }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
          >
            {step === 1 ? "Got it" : "Start earning"} <ChevronRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Step 0: Welcome splash ────────────────────────────────────────────────────
function WelcomeStep({ name, onNext, onSkip }: { name?: string; onNext: () => void; onSkip: () => void }) {
  const feats = [
    { icon: Gift,        color: "#a855f7", label: "800+ live offers" },
    { icon: TrendingUp,  color: "#22c55e", label: "Instant balance updates" },
    { icon: Wallet,      color: "#60a5fa", label: "Withdraw from just $5" },
  ];
  return (
    <motion.div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <Confetti />
      {/* Backdrop */}
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(16px)" }} />

      {/* Card */}
      <motion.div
        className="relative z-10 rounded-4xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl"
        style={{ background: "rgba(10,12,22,0.98)", border: "1.5px solid rgba(34,197,94,0.35)" }}
        initial={{ scale: 0.82, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.88, y: 20 }}
        transition={{ type: "spring", stiffness: 340, damping: 26 }}
      >
        {/* Skip */}
        <button onClick={onSkip} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-white transition-colors" style={{ background: "rgba(255,255,255,0.06)" }}>
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Logo pulse */}
        <motion.div
          className="flex justify-center"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="relative">
            <WinWiLogo size={72} />
            <motion.div
              className="absolute -inset-3 rounded-full"
              style={{ background: "radial-gradient(circle, rgba(34,197,94,0.30) 0%, transparent 70%)" }}
              animate={{ opacity: [0.5, 1, 0.5], scale: [0.9, 1.1, 0.9] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>

        {/* Heading */}
        <div className="space-y-2">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-3xl font-display font-bold text-white">
              Welcome{name ? `, ${name}` : ""}! 🎉
            </h2>
          </motion.div>
          <motion.p
            className="text-muted-foreground text-base"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
          >
            You're all set to turn your free time into real cash. Here's what's waiting for you.
          </motion.p>
        </div>

        {/* Feature pills */}
        <motion.div
          className="flex flex-col gap-2.5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44 }}
        >
          {feats.map((f, i) => (
            <motion.div
              key={f.label}
              className="flex items-center gap-3 p-3 rounded-2xl"
              style={{ background: `${f.color}12`, border: `1px solid ${f.color}28` }}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.10 }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${f.color}22` }}>
                <f.icon className="w-4 h-4" style={{ color: f.color }} />
              </div>
              <span className="text-sm font-medium text-white">{f.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Progress + CTA */}
        <motion.div
          className="flex items-center justify-between pt-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <ProgressDots step={0} total={3} />
          <motion.button
            onClick={onNext}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-black"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 0 20px rgba(34,197,94,0.45)" }}
            whileHover={{ scale: 1.04, boxShadow: "0 0 30px rgba(34,197,94,0.65)" }}
            whileTap={{ scale: 0.97 }}
          >
            <Sparkles className="w-4 h-4" />
            Show me around
          </motion.button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

// ── Main OnboardingTour ───────────────────────────────────────────────────────
interface OnboardingTourProps {
  step: number | null;
  name?: string;
  onNext: () => void;
  onSkip: () => void;
}

function findVisible(attr: string): Element | null {
  const all = Array.from(document.querySelectorAll(`[data-onboarding="${attr}"]`));
  return all.find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) ?? null;
}

function getRect(el: Element | null): DOMRect | null {
  return el ? el.getBoundingClientRect() : null;
}

export function OnboardingTour({ step, name, onNext, onSkip }: OnboardingTourProps) {
  const [, navigate] = useLocation();
  const [earnEl,    setEarnEl]    = useState<Element | null>(null);
  const [cashoutEl, setCashoutEl] = useState<Element | null>(null);
  const [earnRect,    setEarnRect]    = useState<DOMRect | null>(null);
  const [cashoutRect, setCashoutRect] = useState<DOMRect | null>(null);

  // Resolve nav elements on mount and whenever step changes to 1 or 2
  useEffect(() => {
    if (step !== 1 && step !== 2) {
      setEarnEl(null); setCashoutEl(null);
      setEarnRect(null); setCashoutRect(null);
      return;
    }

    // Small delay so the DOM is settled after step transition
    const t = setTimeout(() => {
      const earn    = findVisible("earn");
      const cashout = findVisible("cashout");
      setEarnEl(earn);
      setCashoutEl(cashout);
      setEarnRect(getRect(earn));
      setCashoutRect(getRect(cashout));
    }, 80);

    const update = () => {
      setEarnRect(getRect(findVisible("earn")));
      setCashoutRect(getRect(findVisible("cashout")));
    };
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", update);
    };
  }, [step]);

  function handleFinalNext() {
    onNext();
    setTimeout(() => navigate("/offers"), 300);
  }

  const activeEl   = step === 1 ? earnEl    : cashoutEl;
  const activeRect = step === 1 ? earnRect  : cashoutRect;

  return (
    <AnimatePresence mode="wait">

      {/* Step 0 — Welcome splash */}
      {step === 0 && (
        <WelcomeStep key="welcome" name={name} onNext={onNext} onSkip={onSkip} />
      )}

      {/* Steps 1 & 2 — persistent backdrop, animated highlights + tooltip */}
      {(step === 1 || step === 2) && (
        <motion.div
          key="nav-steps"
          className="fixed inset-0 pointer-events-none"
          style={{ zIndex: 140 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Backdrop — stays visible across step 1 → 2 transition */}
          <div
            className="absolute inset-0 pointer-events-auto"
            style={{ background: "rgba(0,0,0,0.52)" }}
            onClick={onSkip}
          />

          {/* Nav highlight — animates between earn and cashout */}
          <AnimatePresence mode="sync">
            {step === 1 && earnEl && (
              <NavHighlight key="earn" targetEl={earnEl} type="earn" />
            )}
            {step === 2 && cashoutEl && (
              <NavHighlight key="cashout" targetEl={cashoutEl} type="cashout" />
            )}
          </AnimatePresence>

          {/* Progress dots */}
          <div
            className="fixed bottom-0 left-0 right-0 flex items-center justify-center gap-3 py-4 pointer-events-none"
            style={{ zIndex: 165 }}
          >
            <ProgressDots step={step} total={3} />
          </div>

          {/* Tooltip card — animates between step 1 and step 2 */}
          <AnimatePresence mode="wait">
            <div key={`tooltip-${step}`} className="pointer-events-auto">
              <TooltipCard
                rect={activeRect}
                step={step as 1 | 2}
                onNext={step === 1 ? onNext : handleFinalNext}
                onSkip={onSkip}
              />
            </div>
          </AnimatePresence>
        </motion.div>
      )}

    </AnimatePresence>
  );
}

/** Attach this id to the Earn/Offers nav element so the tour can locate it */
export const EARN_TARGET_ID = "onboarding-earn-target";
