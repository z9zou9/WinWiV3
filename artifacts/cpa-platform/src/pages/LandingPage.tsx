import { motion, useAnimation, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Gamepad2, ShieldCheck, User, Zap, LayoutDashboard, Flame, CreditCard, Trophy, Play, Sparkles, TrendingUp, Users, DollarSign, Heart, Target, Globe, Mail, MessageSquare, Send, Twitter, Instagram, Youtube, CheckCircle2, Bot, HelpCircle, Shield } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocation } from "wouter";
import { useEffect, useState, useCallback, useRef } from "react";
import { AuthModal, useAuthModal } from "../components/AuthModal";
import { WinWiLogo } from "../components/WinWiLogo";
import { PaymentBgAnimation } from "../components/PaymentBgAnimation";

const BASE = import.meta.env.BASE_URL;

const OFFER_CARDS = [
  { name: "Coin Master",       category: "Game", img: `${BASE}games/coin-master.jpg`,      reward: "+$84.46" },
  { name: "Rise of Kingdoms",  category: "Game", img: `${BASE}games/rise-of-kingdoms.jpg`, reward: "+$158.54" },
  { name: "Hulu",              category: "App",  img: `${BASE}games/hulu.webp`,            reward: "+$18.37" },
  { name: "Flash Rewards",     category: "App",  img: `${BASE}games/flash.webp`,           reward: "+$94.33" },
  { name: "Disney+",           category: "App",  img: `${BASE}games/disney.webp`,          reward: "+$174.03" },
  { name: "Coin Master",       category: "Game", img: `${BASE}games/coin-master.jpg`,      reward: "+$84.46" },
  { name: "Rise of Kingdoms",  category: "Game", img: `${BASE}games/rise-of-kingdoms.jpg`, reward: "+$158.54" },
  { name: "Hulu",              category: "App",  img: `${BASE}games/hulu.webp`,            reward: "+$18.37" },
  { name: "Flash Rewards",     category: "App",  img: `${BASE}games/flash.webp`,           reward: "+$94.33" },
  { name: "Disney+",           category: "App",  img: `${BASE}games/disney.webp`,          reward: "+$174.03" },
];

// ── Reliable in-view hook — works correctly after SPA navigation ──
// Uses native IntersectionObserver so state resets fresh on every mount.
function useInViewOnce(ref: React.RefObject<Element | null>, margin = "-60px") {
  const [inView, setInView] = useState(false);
  const triggered = useRef(false);
  useEffect(() => {
    triggered.current = false;
    setInView(false);
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !triggered.current) {
          triggered.current = true;
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return inView;
}

// ── Animated counter hook ──
function useCountUp(target: number, inView: boolean, duration = 2.0) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView) return;
    setCount(0);
    let start = 0;
    const steps = duration * 60;
    const inc = target / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [inView, target, duration]);
  return count;
}

// ── Individual feature card with scroll-triggered reveal ──
function FeatureCard({
  icon: Icon, iconBg, iconColor, title, description, delay, stat, statLabel,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string; iconColor: string;
  title: string; description: string; delay: number;
  stat: string; statLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref, "-60px");
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 52, scale: 0.94 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative p-8 rounded-3xl border overflow-hidden cursor-default group"
      style={{
        background: hovered
          ? "rgba(34,197,94,0.06)"
          : "rgba(255,255,255,0.03)",
        borderColor: hovered ? "rgba(34,197,94,0.38)" : "rgba(255,255,255,0.08)",
        boxShadow: hovered
          ? "0 0 40px rgba(34,197,94,0.10), 0 8px 40px rgba(0,0,0,0.30)"
          : "0 4px 20px rgba(0,0,0,0.20)",
        transition: "background 0.35s, border-color 0.35s, box-shadow 0.35s",
      }}
    >
      {/* Radial glow behind icon */}
      <motion.div
        className="absolute top-0 left-0 w-48 h-48 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${iconColor}18 0%, transparent 70%)`, top: -24, left: -24 }}
        animate={{ opacity: hovered ? 1 : 0.4, scale: hovered ? 1.3 : 1 }}
        transition={{ duration: 0.5 }}
      />

      {/* Icon */}
      <motion.div
        className="relative w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
        style={{ background: iconBg }}
        animate={inView
          ? { scale: [0.4, 1.2, 1], rotate: [0, -12, 0], opacity: [0, 1, 1] }
          : { scale: 0.4, opacity: 0 }}
        transition={{ duration: 0.7, delay: delay + 0.2, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <Icon className="w-7 h-7" style={{ color: iconColor }} />
        {/* Icon ping */}
        {inView && (
          <motion.div
            className="absolute inset-0 rounded-2xl border-2 pointer-events-none"
            style={{ borderColor: iconColor }}
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.9, delay: delay + 0.35, ease: "easeOut" }}
          />
        )}
      </motion.div>

      {/* Title */}
      <motion.h3
        className="text-2xl font-bold font-display mb-3"
        initial={{ opacity: 0, x: -10 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.5, delay: delay + 0.3 }}
      >
        {title}
      </motion.h3>

      {/* Description */}
      <motion.p
        className="text-muted-foreground leading-relaxed mb-6"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ duration: 0.5, delay: delay + 0.42 }}
      >
        {description}
      </motion.p>

      {/* Stat pill */}
      <motion.div
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
        style={{ background: `${iconColor}18`, color: iconColor, border: `1px solid ${iconColor}35` }}
        initial={{ opacity: 0, scale: 0.8, y: 8 }}
        animate={inView ? { opacity: 1, scale: 1, y: 0 } : {}}
        transition={{ duration: 0.4, delay: delay + 0.55, type: "spring", stiffness: 300 }}
      >
        <TrendingUp className="w-3 h-3" />
        {stat} · {statLabel}
      </motion.div>

      {/* Bottom glow bar that fills on hover */}
      <motion.div
        className="absolute bottom-0 left-0 h-[2px] rounded-b-full"
        style={{ background: `linear-gradient(90deg, transparent, ${iconColor}, transparent)` }}
        animate={{ width: hovered ? "100%" : "0%", opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
    </motion.div>
  );
}

// ── Stats counter row ──
function StatCounter({ value, suffix, label, icon: Icon, delay }: {
  value: number; suffix: string; label: string;
  icon: React.ComponentType<{ className?: string }>; delay: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInViewOnce(ref, "-40px");
  const count = useCountUp(value, inView, 2.2);
  return (
    <motion.div
      ref={ref}
      className="flex flex-col items-center gap-1"
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <Icon className="w-5 h-5 text-primary mb-1 opacity-70" />
      <div className="text-3xl md:text-4xl font-extrabold tabular-nums">
        {count.toLocaleString()}{suffix}
      </div>
      <div className="text-sm text-muted-foreground font-medium">{label}</div>
    </motion.div>
  );
}

// ── Full features section ──
function FeaturesSection({ onCTA }: { onCTA: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const headerInView = useInViewOnce(headerRef, "-80px");

  // Scroll progress for the section connector line (global scroll)
  const { scrollYProgress } = useScroll();
  const lineWidth = useTransform(scrollYProgress, [0.18, 0.55], ["0%", "100%"]);

  return (
    <section ref={sectionRef} className="relative py-24 overflow-hidden" style={{ background: "rgba(0,0,0,0.18)", position: "relative" }}>
      {/* Ambient blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full blur-[120px] pointer-events-none" style={{ background: "rgba(34,197,94,0.07)" }} />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full blur-[120px] pointer-events-none" style={{ background: "rgba(124,58,237,0.06)" }} />

      <div className="max-w-7xl mx-auto px-6">

        {/* Section header */}
        <div ref={headerRef} className="text-center mb-16">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-4"
            style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.28)" }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={headerInView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <Sparkles className="w-3.5 h-3.5" /> Why WinWi?
          </motion.div>
          <motion.h2
            className="text-4xl md:text-5xl font-extrabold font-display tracking-tight mb-4"
            initial={{ opacity: 0, y: 22 }}
            animate={headerInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Everything You Need to <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">Earn More</span>
          </motion.h2>
          <motion.p
            className="text-lg text-muted-foreground max-w-xl mx-auto"
            initial={{ opacity: 0, y: 14 }}
            animate={headerInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Built for real earners. Instant payouts, top offers, and bank-grade security — all in one platform.
          </motion.p>
        </div>

        {/* Stats counters */}
        <div className="grid grid-cols-3 gap-6 mb-16 p-6 rounded-3xl border border-white/06"
          style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(10px)" }}>
          <StatCounter value={40} suffix="" label="Active Users" icon={Users} delay={0} />
          <StatCounter value={50} suffix="$" label="Total Paid Out" icon={DollarSign} delay={0.1} />
          <StatCounter value={200} suffix="+" label="Live Offers" icon={Flame} delay={0.2} />
        </div>

        {/* Connector line */}
        <div className="hidden md:block relative h-px mb-10 mx-8 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ width: lineWidth, background: "linear-gradient(90deg, rgba(34,197,94,0.0), rgba(34,197,94,0.8), rgba(34,197,94,0.0))" }}
          />
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard
            icon={Zap}
            iconBg="rgba(34,197,94,0.15)" iconColor="#22c55e"
            title="Instant Cashouts"
            description="No waiting weeks for your money. Withdraw instantly once you hit the $5 minimum threshold via PayPal, Crypto or Gift Card."
            delay={0}
            stat="< 2 min" statLabel="avg payout"
          />
          <FeatureCard
            icon={Gamepad2}
            iconBg="rgba(124,58,237,0.18)" iconColor="#a78bfa"
            title="Premium Offers"
            description="We partner directly with top brands and game developers to bring you the highest-paying tasks available anywhere."
            delay={0.14}
            stat="1,200+" statLabel="live offers"
          />
          <FeatureCard
            icon={ShieldCheck}
            iconBg="rgba(59,130,246,0.15)" iconColor="#60a5fa"
            title="Secure & Verified"
            description="Advanced anti-fraud protection ensures a fair ecosystem. Your data and earnings are always safe and fully guaranteed."
            delay={0.28}
            stat="99.9%" statLabel="uptime"
          />
        </div>

        {/* CTA row */}
        <motion.div
          className="flex justify-center mt-14"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <motion.button
            onClick={onCTA}
            className="flex items-center gap-2 px-8 py-4 rounded-full font-bold text-base text-primary-foreground"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 0 32px rgba(34,197,94,0.35)" }}
            whileHover={{ scale: 1.05, boxShadow: "0 0 48px rgba(34,197,94,0.55)" }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 22 }}
          >
            Start Earning Free Cash <ArrowRight className="w-5 h-5" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}

// ── WinWi AI Section ──────────────────────────────────────────────────────────
const AI_LINES = [
  "Finds the best offers for your country",
  "Helps fix reward issues instantly",
  "Detects risky IP & VPN behavior",
  "Guides you to earn smarter every day",
  "Picks the best offerwall for your region",
  "Answers your questions 24 / 7",
];

const AI_QUICK = [
  { icon: Sparkles, label: "Best offers for me",            color: "#22c55e" },
  { icon: HelpCircle, label: "Why didn't my reward credit?", color: "#a78bfa" },
  { icon: Shield,    label: "Check my IP quality",          color: "#60a5fa" },
];

const ORBIT_DOTS = [
  { r: 88,  angle: 0,   size: 5, color: "#22c55e", dur: 9  },
  { r: 88,  angle: 130, size: 3, color: "#a78bfa", dur: 9  },
  { r: 88,  angle: 250, size: 4, color: "#34d399", dur: 9  },
  { r: 126, angle: 60,  size: 3, color: "#60a5fa", dur: 14 },
  { r: 126, angle: 200, size: 4, color: "#22c55e", dur: 14 },
  { r: 162, angle: 100, size: 2, color: "#a78bfa", dur: 20 },
  { r: 162, angle: 310, size: 3, color: "#34d399", dur: 20 },
];

function AIOrb({ inView }: { inView: boolean }) {
  return (
    <div className="relative w-full flex items-center justify-center select-none" style={{ height: 440, minHeight: 340 }}>
      {/* Wide ambient radial */}
      <div className="absolute pointer-events-none" style={{
        width: 380, height: 380, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(34,197,94,0.13) 0%, transparent 70%)",
        top: "50%", left: "50%", transform: "translate(-50%,-50%)",
      }} />

      {/* Pulsing rings */}
      {inView && [0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 148 + i * 58, height: 148 + i * 58,
            border: `1px solid rgba(34,197,94,${0.28 - i * 0.07})`,
            top: "50%", left: "50%", x: "-50%", y: "-50%",
          }}
          animate={{ scale: [1, 1.13, 1], opacity: [0.65, 0.18, 0.65] }}
          transition={{ duration: 2.8 + i * 0.9, delay: i * 0.55, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      {/* Orbiting satellite dots */}
      {inView && ORBIT_DOTS.map((d, i) => (
        <motion.div
          key={i}
          className="absolute pointer-events-none"
          style={{ top: "50%", left: "50%", width: 0, height: 0 }}
          initial={{ rotate: d.angle }}
          animate={{ rotate: d.angle + 360 }}
          transition={{ duration: d.dur, repeat: Infinity, ease: "linear" }}
        >
          <div style={{
            position: "absolute",
            width: d.size, height: d.size,
            borderRadius: "50%",
            background: d.color,
            boxShadow: `0 0 ${d.size * 3}px ${d.color}`,
            top: -d.r - d.size / 2,
            left: -d.size / 2,
          }} />
        </motion.div>
      ))}

      {/* Core glowing orb */}
      <motion.div
        className="relative z-10 rounded-full flex items-center justify-center"
        style={{
          width: 118, height: 118,
          background: "radial-gradient(circle at 38% 32%, rgba(52,211,153,0.95), rgba(16,185,129,0.7), rgba(5,150,105,0.45))",
          boxShadow: "0 0 48px rgba(34,197,94,0.55), 0 0 100px rgba(34,197,94,0.22), inset 0 1px 0 rgba(255,255,255,0.22)",
        }}
        animate={inView ? { scale: [1, 1.05, 1] } : {}}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <Bot style={{ width: 48, height: 48, color: "white", filter: "drop-shadow(0 0 10px rgba(255,255,255,0.55))" }} />
      </motion.div>

      {/* Floating mini card — "analyzing..." */}
      <motion.div
        className="absolute z-20 rounded-2xl px-4 py-3 pointer-events-none"
        style={{
          background: "rgba(5,11,22,0.92)", border: "1px solid rgba(34,197,94,0.24)",
          backdropFilter: "blur(18px)", top: "14%", right: "4%",
          boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
        }}
        initial={{ opacity: 0, x: 18 }}
        animate={inView ? { opacity: 1, x: 0, y: [0, -7, 0] } : {}}
        transition={{ opacity: { duration: 0.6, delay: 0.5 }, x: { duration: 0.6, delay: 0.5 }, y: { duration: 3.8, repeat: Infinity, ease: "easeInOut", delay: 0.6 } }}
      >
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-2 h-2 rounded-full" style={{ background: "#22c55e", boxShadow: "0 0 6px #22c55e" }} />
          <span className="text-[11px] font-bold text-emerald-400 tracking-wide">WinWi AI</span>
        </div>
        <div className="text-[12px] text-white/80 font-medium whitespace-nowrap">Analyzing your region…</div>
        <div className="flex gap-1 mt-2">
          {[0, 1, 2].map((i) => (
            <motion.div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: "#22c55e" }}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.28 }}
            />
          ))}
        </div>
      </motion.div>

      {/* Floating result card — best offer found */}
      <motion.div
        className="absolute z-20 rounded-2xl px-4 py-3 pointer-events-none"
        style={{
          background: "rgba(5,11,22,0.92)", border: "1px solid rgba(167,139,250,0.24)",
          backdropFilter: "blur(18px)", bottom: "12%", left: "2%",
          boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
        }}
        initial={{ opacity: 0, x: -18 }}
        animate={inView ? { opacity: 1, x: 0, y: [0, 7, 0] } : {}}
        transition={{ opacity: { duration: 0.6, delay: 0.8 }, x: { duration: 0.6, delay: 0.8 }, y: { duration: 4.2, repeat: Infinity, ease: "easeInOut", delay: 1 } }}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 style={{ width: 14, height: 14, color: "#a78bfa" }} />
          <span className="text-[11px] font-bold text-violet-400 tracking-wide">Best match found</span>
        </div>
        <div className="text-[12px] text-white/80 font-medium mt-1 whitespace-nowrap">Rise of Kingdoms · <span className="text-emerald-400 font-bold">+$158.54</span></div>
      </motion.div>
    </div>
  );
}

function WinWiAISection({ onCTA }: { onCTA: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInViewOnce(ref, "-60px");
  const [lineIdx, setLineIdx] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const target = AI_LINES[lineIdx];
    let i = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setDisplayText("");
    setIsTyping(true);

    function tick() {
      if (i < target.length) {
        i++;
        setDisplayText(target.slice(0, i));
        const t = setTimeout(tick, 36);
        timers.push(t);
      } else {
        setIsTyping(false);
        const t = setTimeout(() => setLineIdx((p) => (p + 1) % AI_LINES.length), 2400);
        timers.push(t);
      }
    }

    const start = setTimeout(tick, 300);
    timers.push(start);
    return () => timers.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, lineIdx]);

  return (
    <section ref={ref} className="relative py-24 overflow-hidden" style={{ background: "rgba(0,0,0,0.14)" }}>
      {/* Ambient blobs */}
      <div className="absolute pointer-events-none" style={{ top: 0, right: 0, width: 520, height: 520, borderRadius: "50%", background: "rgba(34,197,94,0.07)", filter: "blur(130px)" }} />
      <div className="absolute pointer-events-none" style={{ bottom: 0, left: 0, width: 400, height: 400, borderRadius: "50%", background: "rgba(124,58,237,0.06)", filter: "blur(120px)" }} />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">

          {/* ── Left: text content ── */}
          <motion.div
            initial={{ opacity: 0, x: -36 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-6"
              style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.28)" }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Powered by AI
            </motion.div>

            {/* Title */}
            <motion.h2
              className="text-5xl md:text-6xl font-extrabold font-display tracking-tight mb-3 leading-tight"
              initial={{ opacity: 0, y: 22 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              WinWi{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">AI</span>
            </motion.h2>

            {/* Subtitle */}
            <motion.p
              className="text-lg text-muted-foreground font-medium mb-8"
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.18 }}
            >
              Your smart rewards assistant — always on, always learning.
            </motion.p>

            {/* Typing animation card */}
            <motion.div
              className="rounded-2xl p-5 mb-7"
              style={{
                background: "rgba(34,197,94,0.04)",
                border: "1px solid rgba(34,197,94,0.18)",
                backdropFilter: "blur(14px)",
              }}
              initial={{ opacity: 0, y: 18 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.26 }}
            >
              {/* Header row */}
              <div className="flex items-center gap-2.5 mb-3">
                <motion.div
                  className="w-2 h-2 rounded-full"
                  style={{ background: "#22c55e", boxShadow: "0 0 8px #22c55e" }}
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                />
                <span className="text-[11px] font-bold text-emerald-400 tracking-widest uppercase">WinWi AI</span>
                {/* Progress dots */}
                <div className="ml-auto flex gap-1">
                  {AI_LINES.map((_, i) => (
                    <motion.div
                      key={i}
                      className="rounded-full"
                      animate={{ width: i === lineIdx ? 16 : 5, background: i === lineIdx ? "#22c55e" : "rgba(255,255,255,0.15)" }}
                      transition={{ duration: 0.3 }}
                      style={{ height: 5, borderRadius: 3 }}
                    />
                  ))}
                </div>
              </div>
              {/* Typed text */}
              <p className="text-[15px] text-white/90 font-medium" style={{ minHeight: "1.6em", lineHeight: 1.6 }}>
                {displayText}
                {isTyping && (
                  <span
                    className="inline-block align-middle ml-0.5"
                    style={{ width: 2, height: "1em", background: "#22c55e", borderRadius: 1, verticalAlign: "middle", animation: "pulse 0.9s step-start infinite" }}
                  />
                )}
              </p>
            </motion.div>

            {/* Quick action chips */}
            <motion.div
              className="flex flex-wrap gap-2.5"
              initial={{ opacity: 0, y: 14 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.38 }}
            >
              {AI_QUICK.map(({ icon: Icon, label, color }, i) => (
                <motion.button
                  key={i}
                  onClick={onCTA}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold"
                  style={{ background: `${color}12`, color, border: `1px solid ${color}30`, cursor: "pointer" }}
                  whileHover={{ scale: 1.06, boxShadow: `0 0 22px ${color}28`, borderColor: `${color}65` }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22 }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </motion.button>
              ))}
            </motion.div>

            {/* CTA link */}
            <motion.button
              onClick={onCTA}
              className="flex items-center gap-2 mt-8 text-sm font-semibold"
              style={{ color: "#22c55e", background: "none", border: "none", cursor: "pointer", padding: 0 }}
              initial={{ opacity: 0 }}
              animate={inView ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.52 }}
              whileHover={{ x: 4 }}
            >
              Try WinWi AI after signing up <ArrowRight className="w-4 h-4" />
            </motion.button>
          </motion.div>

          {/* ── Right: animated orb ── */}
          <motion.div
            initial={{ opacity: 0, x: 36 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            <AIOrb inView={inView} />
          </motion.div>

        </div>
      </div>
    </section>
  );
}

// ── About Us Section ──
function AboutSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInViewOnce(ref, "-80px");

  const steps = [
    { icon: Target, color: "#22c55e", bg: "rgba(34,197,94,0.14)", title: "Sign Up Free", desc: "Create your account in under 60 seconds — no credit card, no fees, ever." },
    { icon: Gamepad2, color: "#a78bfa", bg: "rgba(124,58,237,0.16)", title: "Complete Offers", desc: "Play games, test apps, fill surveys and watch your balance grow in real time." },
    { icon: DollarSign, color: "#60a5fa", bg: "rgba(59,130,246,0.15)", title: "Cash Out Instantly", desc: "Withdraw to PayPal, Crypto, or Gift Cards the moment you hit just $5." },
  ];

  const values = [
    { icon: Heart, label: "Community First" },
    { icon: ShieldCheck, label: "Fraud-Free" },
    { icon: Globe, label: "Worldwide Access" },
    { icon: Zap, label: "Instant Payouts" },
  ];

  return (
    <section ref={ref} id="about" className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-0 top-1/3 w-80 h-80 rounded-full blur-[110px]" style={{ background: "rgba(124,58,237,0.07)" }} />
        <div className="absolute right-0 bottom-0 w-80 h-80 rounded-full blur-[110px]" style={{ background: "rgba(34,197,94,0.06)" }} />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-4"
            style={{ background: "rgba(124,58,237,0.14)", color: "#a78bfa", border: "1px solid rgba(124,58,237,0.30)" }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <Heart className="w-3.5 h-3.5" /> About WinWi
          </motion.div>
          <motion.h2
            className="text-4xl md:text-5xl font-extrabold font-display tracking-tight mb-4"
            initial={{ opacity: 0, y: 22 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Built for People Who Value<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-primary">Their Time</span>
          </motion.h2>
          <motion.p
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 14 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            WinWi was founded with one mission: give everyone a simple, trustworthy way to earn real money online — no gimmicks, no hidden catches.
          </motion.p>
        </div>

        {/* How it works — 3-step timeline */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {/* Connecting line (desktop) */}
          <div className="hidden md:block absolute top-10 left-[16.5%] right-[16.5%] h-px" style={{ background: "linear-gradient(90deg, rgba(34,197,94,0.4), rgba(124,58,237,0.4), rgba(59,130,246,0.4))" }} />

          {steps.map((step, i) => (
            <motion.div
              key={i}
              className="relative flex flex-col items-center text-center p-6 rounded-3xl"
              style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)" }}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Step number bubble */}
              <motion.div
                className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold"
                style={{ background: step.bg, color: step.color, border: `1.5px solid ${step.color}55` }}
                initial={{ scale: 0 }}
                animate={inView ? { scale: 1 } : {}}
                transition={{ delay: 0.25 + i * 0.15, type: "spring", stiffness: 400, damping: 18 }}
              >
                {i + 1}
              </motion.div>

              {/* Icon */}
              <motion.div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 mt-2"
                style={{ background: step.bg }}
                animate={inView ? { scale: [0.5, 1.15, 1], opacity: [0, 1, 1] } : { scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.65, delay: 0.3 + i * 0.15, ease: [0.34, 1.56, 0.64, 1] }}
              >
                <step.icon className="w-7 h-7" style={{ color: step.color }} />
              </motion.div>

              <h3 className="text-lg font-bold mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Values row */}
        <motion.div
          className="flex flex-wrap justify-center gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.55 }}
        >
          {values.map(({ icon: Icon, label }, i) => (
            <motion.div
              key={i}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.10)", color: "#cbd5e1" }}
              whileHover={{ scale: 1.06, borderColor: "rgba(34,197,94,0.40)", color: "#22c55e", background: "rgba(34,197,94,0.07)" }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
            >
              <Icon className="w-4 h-4" />
              {label}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ── Contact Section ──
function ContactSection() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInViewOnce(ref, "-60px");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !email || !message) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch(`${BASE}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to send");
      }
      setSent(true);
      setName(""); setEmail(""); setMessage("");
      setTimeout(() => setSent(false), 5000);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const socials = [
    { icon: Twitter, label: "Twitter", href: "#" },
    { icon: Instagram, label: "Instagram", href: "#" },
    { icon: Youtube, label: "YouTube", href: "#" },
  ];

  return (
    <section ref={ref} id="contact" className="relative py-24 overflow-hidden border-t border-white/06">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[600px] h-[400px] rounded-full blur-[130px]" style={{ background: "rgba(34,197,94,0.05)" }} />
      </div>

      <div className="max-w-6xl mx-auto px-6 relative z-10">
        {/* Header */}
        <div className="text-center mb-14">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-4"
            style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.28)" }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Get in Touch
          </motion.div>
          <motion.h2
            className="text-4xl md:text-5xl font-extrabold font-display tracking-tight mb-4"
            initial={{ opacity: 0, y: 22 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            We'd Love to <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">Hear From You</span>
          </motion.h2>
          <motion.p
            className="text-lg text-muted-foreground max-w-xl mx-auto"
            initial={{ opacity: 0, y: 14 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Questions, feedback, or partnership inquiries — our team typically replies within 24 hours.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
          {/* Contact info column */}
          <motion.div
            className="md:col-span-2 flex flex-col gap-5"
            initial={{ opacity: 0, x: -30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {/* Email card */}
            <div className="p-5 rounded-2xl flex items-start gap-4" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(34,197,94,0.15)" }}>
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-0.5">Email us</p>
                <p className="text-sm font-semibold text-foreground">winwisupport@gmail.com</p>
              </div>
            </div>

            {/* Response time */}
            <div className="p-5 rounded-2xl flex items-start gap-4" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(34,197,94,0.15)" }}>
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-0.5">Response time</p>
                <p className="text-sm font-semibold text-foreground">Usually within 24 hours</p>
              </div>
            </div>

            {/* Socials */}
            <div className="p-5 rounded-2xl" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <p className="text-xs text-muted-foreground font-medium mb-3">Follow us</p>
              <div className="flex gap-2">
                {socials.map(({ icon: Icon, label, href }) => (
                  <motion.a
                    key={label}
                    href={href}
                    title={label}
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)", color: "#94a3b8" }}
                    whileHover={{ scale: 1.12, color: "#22c55e", borderColor: "rgba(34,197,94,0.40)", background: "rgba(34,197,94,0.10)" }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  >
                    <Icon className="w-4 h-4" />
                  </motion.a>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Contact form */}
          <motion.form
            onSubmit={handleSubmit}
            className="md:col-span-3 p-8 rounded-3xl flex flex-col gap-4"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            {/* Success banner */}
            {sent && (
              <motion.div
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold"
                style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.30)" }}
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
              >
                <CheckCircle2 className="w-4 h-4" /> Message sent! We'll get back to you shortly.
              </motion.div>
            )}
            {/* Error banner */}
            {formError && (
              <motion.div
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold"
                style={{ background: "rgba(239,68,68,0.12)", color: "#f87171", border: "1px solid rgba(239,68,68,0.30)" }}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {formError}
              </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Your Name</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="John Doe"
                  required
                  className="px-4 py-3 rounded-xl text-sm outline-none transition-all"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.10)",
                    color: "#f1f5f9",
                  }}
                  onFocus={e => { e.target.style.borderColor = "rgba(34,197,94,0.50)"; e.target.style.boxShadow = "0 0 0 3px rgba(34,197,94,0.10)"; }}
                  onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.10)"; e.target.style.boxShadow = "none"; }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Email Address</label>
                <input
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  type="email"
                  placeholder="john@email.com"
                  required
                  className="px-4 py-3 rounded-xl text-sm outline-none transition-all"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.10)",
                    color: "#f1f5f9",
                  }}
                  onFocus={e => { e.target.style.borderColor = "rgba(34,197,94,0.50)"; e.target.style.boxShadow = "0 0 0 3px rgba(34,197,94,0.10)"; }}
                  onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.10)"; e.target.style.boxShadow = "none"; }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Message</label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                rows={5}
                required
                className="px-4 py-3 rounded-xl text-sm outline-none resize-none transition-all"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.10)",
                  color: "#f1f5f9",
                }}
                onFocus={e => { e.currentTarget.style.borderColor = "rgba(34,197,94,0.50)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(34,197,94,0.10)"; }}
                onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.10)"; e.currentTarget.style.boxShadow = "none"; }}
              />
            </div>

            <motion.button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm text-primary-foreground disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 0 24px rgba(34,197,94,0.30)" }}
              whileHover={!submitting ? { scale: 1.02, boxShadow: "0 0 36px rgba(34,197,94,0.50)" } : {}}
              whileTap={!submitting ? { scale: 0.97 } : {}}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
            >
              {submitting
                ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending…</>
                : <><Send className="w-4 h-4" /> Send Message</>
              }
            </motion.button>
          </motion.form>
        </div>
      </div>
    </section>
  );
}

// ── Interactive offer card (state-based hover, no whileHover nesting issues) ──
function OfferCardItem({ card, onPlay }: { card: { name: string; category: string; img: string; reward: string }; onPlay: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);

  return (
    <motion.div
      className="relative flex-shrink-0 w-[165px] rounded-2xl overflow-hidden select-none cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setTapped(false); }}
      onTouchStart={() => setHovered(true)}
      onTouchEnd={() => setTimeout(() => setHovered(false), 600)}
      animate={{
        scale: hovered ? 1.06 : 1,
        y: hovered ? -7 : 0,
        boxShadow: hovered
          ? "0 0 32px rgba(34,197,94,0.30), 0 16px 40px rgba(0,0,0,0.45)"
          : "0 4px 24px rgba(0,0,0,0.25)",
      }}
      transition={{ type: "spring", stiffness: 340, damping: 22 }}
      style={{
        background: "rgba(255,255,255,0.04)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        border: hovered ? "1px solid rgba(34,197,94,0.50)" : "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Thumbnail */}
      <div className="p-3 pb-0 relative">
        <div className="relative overflow-hidden rounded-xl">
          <img src={card.img} alt={card.name} className="w-full h-[95px] object-cover" draggable={false} />

          {/* Shimmer sweep */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{ background: "linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.18) 50%, transparent 70%)" }}
            animate={hovered ? { x: ["-100%", "200%"] } : { x: "-100%" }}
            transition={{ duration: 0.55, ease: "easeInOut" }}
          />

          {/* HOT badge */}
          <motion.div
            className="absolute top-2 right-2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold"
            style={{ background: "rgba(34,197,94,0.90)", color: "#fff" }}
            animate={{ scale: hovered ? 1 : 0.5, opacity: hovered ? 1 : 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <Sparkles className="w-2.5 h-2.5" /> HOT
          </motion.div>
        </div>
      </div>

      {/* Card body */}
      <div className="p-3 pt-2.5 flex flex-col gap-1.5">
        <p className="text-xs font-semibold text-foreground truncate">{card.name}</p>
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.30)" }}>
            {card.category}
          </span>
          <motion.p className="text-sm font-extrabold text-primary" animate={{ scale: hovered ? 1.08 : 1 }} transition={{ duration: 0.18 }}>
            {card.reward}
          </motion.p>
        </div>

        {/* Play Offer button */}
        <motion.button
          onClick={(e) => { e.stopPropagation(); setTapped(true); setTimeout(() => setTapped(false), 300); onPlay(); }}
          animate={{
            scale: tapped ? 0.92 : 1,
            background: hovered ? "rgba(34,197,94,0.32)" : "rgba(34,197,94,0.14)",
            boxShadow: hovered ? "0 0 18px rgba(34,197,94,0.40)" : "none",
          }}
          transition={{ type: "spring", stiffness: 440, damping: 20 }}
          className="mt-1 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold"
          style={{ color: "#22c55e", border: "1px solid rgba(34,197,94,0.28)" }}
        >
          <Play className="w-3 h-3 fill-current shrink-0" /> Play Offer
        </motion.button>
      </div>

      {/* Full-card CTA overlay — controlled by parent hover state */}
      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl"
        style={{ background: "rgba(6,10,22,0.84)", backdropFilter: "blur(6px)", pointerEvents: hovered ? "auto" : "none" }}
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.20 }}
        onClick={onPlay}
      >
        <motion.div
          className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{ background: "rgba(34,197,94,0.22)", border: "1.5px solid rgba(34,197,94,0.55)" }}
          animate={{ scale: hovered ? 1 : 0.6, rotate: hovered ? 0 : -20 }}
          transition={{ type: "spring", stiffness: 360, damping: 20 }}
        >
          <Play className="w-5 h-5 fill-current text-primary ml-0.5" />
        </motion.div>
        <div className="text-center px-3">
          <p className="text-[11px] font-semibold text-white/80">Sign up to earn</p>
          <p className="text-base font-extrabold text-primary">{card.reward}</p>
        </div>
        <motion.div
          className="px-4 py-1.5 rounded-full text-[11px] font-bold text-white"
          style={{ background: "rgba(34,197,94,0.80)" }}
          animate={{ y: hovered ? 0 : 8, opacity: hovered ? 1 : 0 }}
          transition={{ delay: 0.08, duration: 0.18 }}
        >
          Start Earning →
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

function OfferCarousel({ cards, onPlay, onPause, onResume, controls }: {
  cards: { name: string; category: string; img: string; reward: string }[];
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  controls: ReturnType<typeof useAnimation>;
}) {
  return (
    <section
      className="relative overflow-hidden py-10 -mt-4"
      onMouseEnter={onPause}
      onMouseLeave={onResume}
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 w-28 z-10 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-28 z-10 bg-gradient-to-l from-background to-transparent" />
      <motion.div className="flex gap-4 w-max px-4" animate={controls}>
        {cards.map((card, i) => (
          <OfferCardItem key={i} card={card} onPlay={onPlay} />
        ))}
      </motion.div>
    </section>
  );
}

export default function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { open, defaultTab, openLogin, openRegister, close } = useAuthModal();
  const carouselControls = useAnimation();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      setLocation("/dashboard");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  // Start/restart carousel scroll
  const startCarousel = useCallback(() => {
    carouselControls.start({
      x: ["0%", "-50%"],
      transition: { duration: 32, ease: "linear", repeat: Infinity, repeatType: "loop" },
    });
  }, [carouselControls]);

  useEffect(() => { startCarousel(); }, [startCarousel]);

  const [loginBurst, setLoginBurst] = useState(false);
  const [signupBurst, setSignupBurst] = useState(false);

  function handleLogin() {
    setLoginBurst(true);
    setTimeout(() => { setLoginBurst(false); openLogin(); }, 80);
  }
  function handleSignup() {
    setSignupBurst(true);
    setTimeout(() => { setSignupBurst(false); openRegister(); }, 80);
  }

  if (isLoading) return null;

  return (
    <div className="relative min-h-screen bg-background selection:bg-primary/30 overflow-hidden">
      <PaymentBgAnimation showAICard />
      {open && <AuthModal onClose={close} defaultTab={defaultTab} />}

      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">

          {/* Logo + wordmark */}
          <div className="flex items-center gap-2 md:gap-2.5">
            <WinWiLogo size={48} className="w-11 h-11 md:w-12 md:h-12" />
            <span
              style={{
                fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
                fontWeight: 800,
                fontSize: "clamp(1.5rem, 5.5vw, 2.1rem)",
                letterSpacing: "-0.04em",
                lineHeight: 1,
                color: "white",
              }}
            >
              Win<span style={{ color: "#22c55e" }}>Wi</span>
            </span>
          </div>

          {/* Centre nav links — desktop only */}
          <div className="hidden md:flex items-center gap-1">
            {[
              { label: "Dashboard",   icon: LayoutDashboard },
              { label: "Earn",        icon: Flame },
              { label: "Cashout",     icon: CreditCard },
              { label: "Leaderboard", icon: Trophy },
            ].map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={openLogin}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all"
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Auth buttons */}
          <div className="flex items-center gap-2.5">
            <motion.button
              onClick={handleLogin}
              whileTap={{ scale: 0.84 }}
              animate={loginBurst
                ? { scale: [1, 1.12, 1], boxShadow: ["0 0 0px rgba(255,255,255,0)", "0 0 18px rgba(255,255,255,0.35)", "0 0 0px rgba(255,255,255,0)"] }
                : { scale: 1 }
              }
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="px-4 py-2 md:px-5 md:py-2.5 rounded-full border border-border text-sm font-semibold text-foreground hover:bg-secondary/60"
            >
              Log In
            </motion.button>
            <motion.button
              onClick={handleSignup}
              whileTap={{ scale: 0.84 }}
              animate={signupBurst
                ? { scale: [1, 1.13, 1], boxShadow: ["0 0 15px rgba(34,197,94,0.3)", "0 0 32px rgba(34,197,94,0.75)", "0 0 15px rgba(34,197,94,0.3)"] }
                : { scale: 1, boxShadow: "0 0 15px rgba(34,197,94,0.3)" }
              }
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="px-4 py-2 md:px-5 md:py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold whitespace-nowrap"
            >
              Sign Up
            </motion.button>
          </div>

        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 md:pt-40 pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] max-w-4xl bg-primary/20 blur-[120px] rounded-full pointer-events-none -z-10" />
        <img
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt="Abstract Background"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none -z-20 mix-blend-screen"
        />

        <div className="max-w-7xl mx-auto px-6 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/80 border border-border mb-8 backdrop-blur-md"
          >
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium text-muted-foreground">100% Reliable — Instant & Trusted Payouts</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-display font-extrabold tracking-tight mb-6 leading-tight"
          >
            Turn Your Free Time <br className="hidden md:block" />
            Into <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-300">Real Cash</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
          >
            Play games, test apps, and share your opinion. Earn coins instantly and cash out via PayPal, Crypto, or Gift Cards starting at just $5.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button
              onClick={openRegister}
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-primary text-primary-foreground font-bold text-lg flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] hover:-translate-y-1 transition-all"
            >
              Start Earning Now <ArrowRight className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="flex -space-x-2">
                {[1,2,3,4].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full bg-secondary border-2 border-background flex items-center justify-center">
                    <User className="w-4 h-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
              <span>Join to us</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Offer Carousel */}
      <OfferCarousel cards={OFFER_CARDS} onPlay={openRegister} onPause={() => carouselControls.stop()} onResume={startCarousel} controls={carouselControls} />

      {/* Features Section — scroll-triggered */}
      <FeaturesSection onCTA={openRegister} />

      {/* WinWi AI */}
      <WinWiAISection onCTA={openRegister} />

      {/* About Us */}
      <AboutSection />

      {/* Contact */}
      <ContactSection />

      {/* Footer */}
      <footer className="border-t border-white/10 bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 pt-14 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">

            {/* Brand column */}
            <div className="md:col-span-1 flex flex-col gap-5">
              <WinWiLogo size={40} />
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                On the way to be the <span className="text-primary font-semibold">#1 platform</span> to earn rewards online. Join thousands of users turning their spare time into real money every day.
              </p>
              <div className="flex items-center gap-3 mt-1">
                {[
                  { icon: <Twitter className="w-4 h-4" />, href: "#", label: "Twitter" },
                  { icon: <Send className="w-4 h-4" />, href: "https://t.me/winwi2025", label: "Telegram" },
                  { icon: <Instagram className="w-4 h-4" />, href: "#", label: "Instagram" },
                  { icon: <Youtube className="w-4 h-4" />, href: "#", label: "YouTube" },
                ].map(({ icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="w-9 h-9 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-colors"
                  >
                    {icon}
                  </a>
                ))}
              </div>
            </div>

            {/* Platform links */}
            <div className="flex flex-col gap-4">
              <h4 className="text-sm font-bold text-foreground tracking-wide">Platform</h4>
              {[
                { label: "Earn", href: "#" },
                { label: "Withdraw", href: "#" },
                { label: "Rewards", href: "#" },
              ].map(({ label, href }) => (
                <a key={label} href={href} className="text-sm text-muted-foreground hover:text-primary transition-colors">{label}</a>
              ))}
            </div>

            {/* Support links */}
            <div className="flex flex-col gap-4">
              <h4 className="text-sm font-bold text-foreground tracking-wide">Support</h4>
              {[
                { label: "Help Center", href: "#" },
                { label: "Contact Support", href: "#contact" },
              ].map(({ label, href }) => (
                <a key={label} href={href} className="text-sm text-muted-foreground hover:text-primary transition-colors">{label}</a>
              ))}
            </div>

            {/* Newsletter */}
            <div className="flex flex-col gap-4">
              <h4 className="text-sm font-bold text-foreground tracking-wide">Stay Updated</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">Subscribe to get the latest earning tips.</p>
              <form
                onSubmit={(e) => e.preventDefault()}
                className="flex items-center gap-2 mt-1"
              >
                <div className="flex-1 flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2">
                  <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                  <input
                    type="email"
                    placeholder="Enter your email"
                    className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0 hover:bg-primary/90 transition-colors"
                >
                  <ArrowRight className="w-4 h-4 text-primary-foreground" />
                </button>
              </form>
            </div>

          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} WinWi. All rights reserved.</span>
            <div className="flex items-center gap-5">
              {["Privacy Policy", "Terms of Service", "Cookie Policy"].map((item) => (
                <span key={item} className="hover:text-primary transition-colors cursor-pointer">{item}</span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
