import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, X, Gift, CreditCard, User } from "lucide-react";
import { WinWiLogo } from "./WinWiLogo";

// ─── Types ────────────────────────────────────────────────────────────────────
type AiPhase = "idle" | "center" | "travel" | "impact" | "text";

// ─── Section config ───────────────────────────────────────────────────────────
const SECTIONS = [
  {
    id: "earn",
    Icon: Gift,
    color: "#f97316",
    glow: "rgba(249,115,22,0.65)",
    glowDim: "rgba(249,115,22,0.22)",
    title: "Earn Rewards",
    badge: "🔥",
    desc: "Complete offers, surveys, and tasks from our premium offerwall partners. Real cash credited instantly to your balance.",
    chips: ["8 offerwalls", "Instant credit", "High payouts"],
  },
  {
    id: "cashout",
    Icon: CreditCard,
    color: "#10b981",
    glow: "rgba(16,185,129,0.65)",
    glowDim: "rgba(16,185,129,0.22)",
    title: "Cashout",
    badge: "💸",
    desc: "Withdraw to PayPal, Crypto wallets, or Gift Cards. Fast, secure, and starting from just $5.",
    chips: ["PayPal", "Crypto", "Gift Cards"],
  },
  {
    id: "profile",
    Icon: User,
    color: "#3b82f6",
    glow: "rgba(59,130,246,0.65)",
    glowDim: "rgba(59,130,246,0.22)",
    title: "Your Profile",
    badge: "👤",
    desc: "Track achievements, manage settings, and personalize your entire WinWi experience.",
    chips: ["Stats", "Settings", "Achievements"],
  },
] as const;

// ─── Magical sounds ───────────────────────────────────────────────────────────
function playMagicalReveal() {
  try {
    const ac = new AudioContext();
    const master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    const notes  = [523.25, 659.25, 783.99, 1046.5];
    const delays = [0, 0.22, 0.44, 0.72];
    const durs   = [0.65, 0.65, 0.65, 1.6];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator(); const env = ac.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      osc.connect(env); env.connect(master);
      const t = ac.currentTime + delays[i];
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.14, t + 0.05);
      env.gain.setValueAtTime(0.14, t + durs[i] - 0.18);
      env.gain.linearRampToValueAtTime(0, t + durs[i]);
      osc.start(t); osc.stop(t + durs[i] + 0.05);
      const osc2 = ac.createOscillator(); const env2 = ac.createGain();
      osc2.type = "sine"; osc2.frequency.value = freq * 2.01;
      osc2.connect(env2); env2.connect(master);
      env2.gain.setValueAtTime(0, t);
      env2.gain.linearRampToValueAtTime(0.035, t + 0.04);
      env2.gain.linearRampToValueAtTime(0, t + durs[i] * 0.55);
      osc2.start(t); osc2.stop(t + durs[i] * 0.6);
    });
    const buf = ac.createBuffer(1, ac.sampleRate * 1.8, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.012;
    const noise = ac.createBufferSource(); const flt = ac.createBiquadFilter(); const nEnv = ac.createGain();
    noise.buffer = buf; flt.type = "bandpass"; flt.frequency.value = 4500; flt.Q.value = 0.6;
    noise.connect(flt); flt.connect(nEnv); nEnv.connect(master);
    nEnv.gain.setValueAtTime(0, ac.currentTime);
    nEnv.gain.linearRampToValueAtTime(0.4, ac.currentTime + 0.06);
    nEnv.gain.linearRampToValueAtTime(0, ac.currentTime + 1.4);
    noise.start(ac.currentTime); noise.stop(ac.currentTime + 1.8);
    setTimeout(() => ac.close(), 4500);
  } catch { /* ignore */ }
}

function playImpactSound() {
  try {
    const ac = new AudioContext(); const gain = ac.createGain();
    gain.connect(ac.destination);
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ac.currentTime + 0.07);
    osc.frequency.exponentialRampToValueAtTime(110, ac.currentTime + 0.38);
    osc.connect(gain);
    gain.gain.setValueAtTime(0.2, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.42);
    osc.start(ac.currentTime); osc.stop(ac.currentTime + 0.45);
    setTimeout(() => ac.close(), 600);
  } catch { /* ignore */ }
}

// ─── AI orb particles ─────────────────────────────────────────────────────────
function FloatParticle({ angle, distance, delay, color, size }: {
  angle: number; distance: number; delay: number; color: string; size: number;
}) {
  const rad = (angle * Math.PI) / 180;
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        left: "50%", top: "50%",
        width: size, height: size,
        marginLeft: -size / 2, marginTop: -size / 2,
        background: color,
        filter: `blur(${Math.max(1, size / 3)}px)`,
        boxShadow: `0 0 ${size * 2}px ${color}`,
      }}
      initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
      animate={{
        x: [0, Math.cos(rad) * distance * 0.35, Math.cos(rad) * distance],
        y: [0, Math.sin(rad) * distance * 0.35 - 12, Math.sin(rad) * distance],
        opacity: [0, 0.9, 0.85, 0],
        scale: [0, 1.1, 0.75, 0],
      }}
      transition={{ duration: 2.0 + Math.random() * 0.8, delay, repeat: Infinity, repeatDelay: 0.2 + Math.random() * 1.2, ease: "easeOut" }}
    />
  );
}

function OrbitalDot({ radius, period, size, color, startAngle }: {
  radius: number; period: number; size: number; color: string; startAngle: number;
}) {
  const steps = 37;
  const xs = Array.from({ length: steps }, (_, i) => Math.cos(((startAngle + i * 10) * Math.PI) / 180) * radius);
  const ys = Array.from({ length: steps }, (_, i) => Math.sin(((startAngle + i * 10) * Math.PI) / 180) * radius);
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        left: "50%", top: "50%", width: size, height: size,
        marginLeft: -size / 2, marginTop: -size / 2,
        background: color, boxShadow: `0 0 ${size * 3}px ${color}`,
      }}
      animate={{ x: xs, y: ys }}
      transition={{ duration: period, repeat: Infinity, ease: "linear" }}
    />
  );
}

function ImpactRing({ delay }: { delay: number }) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{ left: "50%", top: "50%", width: 110, height: 110, marginLeft: -55, marginTop: -55, border: "2px solid rgba(52,211,153,0.75)" }}
      initial={{ scale: 0.3, opacity: 0.95 }}
      animate={{ scale: 3.0, opacity: 0 }}
      transition={{ duration: 0.95, delay, ease: "easeOut" }}
    />
  );
}

// ─── Cinematic text reveal ────────────────────────────────────────────────────
function CinematicText() {
  const main = "WinWi AI".split("");
  const sub  = "Next Gen".split("");
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      style={{ position: "fixed", inset: 0, zIndex: 205, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}
    >
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        style={{ height: 1, width: 200, marginBottom: 24, background: "linear-gradient(90deg, transparent, #34d399, transparent)" }}
      />
      <div style={{ display: "flex" }}>
        {main.map((ch, i) => (
          <motion.span key={i}
            initial={{ opacity: 0, y: 22, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.55, delay: 0.08 + i * 0.055, ease: "easeOut" }}
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontWeight: 800, lineHeight: 1,
              fontSize: "clamp(2.5rem, 7.5vw, 5rem)",
              letterSpacing: "-0.045em",
              color: ch === "W" && i === 4 ? "#22c55e" : "white",
              textShadow: "0 0 50px rgba(52,211,153,0.5), 0 0 100px rgba(52,211,153,0.2)",
            }}
          >{ch === " " ? "\u00A0" : ch}</motion.span>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: 6 }}>
        {sub.map((ch, i) => (
          <motion.span key={i}
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.5, delay: 0.55 + i * 0.055, ease: "easeOut" }}
            style={{
              fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif",
              fontWeight: 700, fontSize: "clamp(1rem, 3.2vw, 1.9rem)",
              letterSpacing: "0.22em", color: "rgba(52,211,153,0.85)",
              textTransform: "uppercase", textShadow: "0 0 28px rgba(52,211,153,0.65)",
            }}
          >{ch === " " ? "\u00A0" : ch}</motion.span>
        ))}
      </div>
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
        style={{ height: 1, width: 200, marginTop: 24, background: "linear-gradient(90deg, transparent, #34d399, transparent)" }}
      />
      <motion.p
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 0.45, y: 0 }}
        transition={{ duration: 0.5, delay: 1.1 }}
        style={{ marginTop: 18, fontSize: 11, letterSpacing: "0.24em", color: "rgba(255,255,255,0.45)", textTransform: "uppercase", fontWeight: 600 }}
      >
        Your AI assistant is ready
      </motion.p>
    </motion.div>
  );
}

// ─── Section highlight ring (sits above sidebar z-40 AND bottom nav z-50) ────
function NavRing({ rect, color, glow }: { rect: DOMRect; color: string; glow: string }) {
  const isMobile = window.innerWidth < 1024;
  const pad = isMobile ? 4 : 7;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.88 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      style={{
        position: "fixed",
        left: rect.left - pad, top: rect.top - pad,
        width: rect.width + pad * 2, height: rect.height + pad * 2,
        borderRadius: isMobile ? 14 : 18,
        border: `${isMobile ? 1.5 : 2}px solid ${color}${isMobile ? "90" : ""}`,
        boxShadow: isMobile
          ? `0 0 0 2px ${color}18, 0 0 16px ${glow}60`
          : `0 0 0 4px ${color}22, 0 0 32px ${glow}, 0 0 64px ${glow}`,
        pointerEvents: "none",
        zIndex: 55,
      }}
    >
      {/* Breathing inner fill */}
      <motion.div
        style={{ position: "absolute", inset: 0, borderRadius: isMobile ? 12 : 15, background: `linear-gradient(135deg, ${color}18, transparent)` }}
        animate={{ opacity: [0.3, 0.7, 0.3] }}
        transition={{ duration: 2.2, repeat: Infinity }}
      />
      {/* Corner dots — desktop only */}
      {!isMobile && [
        { top: -3, left: -3 },
        { top: -3, right: -3 },
        { bottom: -3, left: -3 },
        { bottom: -3, right: -3 },
      ].map((pos, i) => (
        <motion.div
          key={i}
          style={{ position: "absolute", width: 5, height: 5, borderRadius: "50%", background: color, boxShadow: `0 0 6px ${color}`, ...pos }}
          animate={{ scale: [1, 1.6, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </motion.div>
  );
}

// ─── Themed particle effects per section ──────────────────────────────────────
function SectionParticles({ id, color }: { id: string; color: string }) {
  if (id === "earn") {
    // 🔥 Fire embers — orange/red dots floating upward
    const embers = Array.from({ length: 10 }, (_, i) => ({
      x: 8 + i * 9,
      size: 3 + (i % 3),
      color: i % 2 === 0 ? "#f97316" : "#ef4444",
      delay: (i * 0.22) % 2,
      dur: 1.4 + (i % 4) * 0.3,
    }));
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 20, overflow: "hidden" }}>
        {embers.map((e, i) => (
          <motion.div
            key={i}
            style={{
              position: "absolute", bottom: 0, left: `${e.x}%`,
              width: e.size, height: e.size + 1, borderRadius: "50% 50% 40% 40%",
              background: `radial-gradient(ellipse at 40% 30%, #fff8, ${e.color})`,
              boxShadow: `0 0 6px ${e.color}, 0 0 14px ${e.color}80`,
            }}
            animate={{ y: -(90 + (i % 4) * 25), x: ((i % 3) - 1) * 12, opacity: [0, 1, 0], scale: [0.4, 1, 0.2] }}
            transition={{ duration: e.dur, delay: e.delay, repeat: Infinity, ease: "easeOut" }}
          />
        ))}
        {/* Central flame glow */}
        <motion.div
          style={{
            position: "absolute", bottom: 0, left: "45%", transform: "translateX(-50%)",
            width: 40, height: 60, borderRadius: "50% 50% 30% 30%",
            background: "radial-gradient(ellipse at 50% 80%, #f9731640, transparent 70%)",
            pointerEvents: "none",
          }}
          animate={{ opacity: [0.4, 0.9, 0.4], scaleX: [0.9, 1.1, 0.9] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    );
  }

  if (id === "cashout") {
    // 💚 Green money — $ signs and coins floating upward
    const coins = Array.from({ length: 8 }, (_, i) => ({
      x: 6 + i * 11,
      delay: (i * 0.28) % 2.5,
      dur: 1.8 + (i % 3) * 0.5,
      isDollar: i % 3 === 0,
    }));
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 20, overflow: "hidden" }}>
        {coins.map((c, i) => (
          <motion.div
            key={i}
            style={{
              position: "absolute", bottom: "8%", left: `${c.x}%`,
              color: "#10b981",
              fontSize: c.isDollar ? 13 : 10,
              fontWeight: 800,
              lineHeight: 1,
              filter: "drop-shadow(0 0 5px #10b981)",
              userSelect: "none",
            }}
            animate={{ y: -(80 + (i % 3) * 30), x: ((i % 3) - 1) * 8, opacity: [0, 1, 0], rotate: ((i % 2) - 0.5) * 40 }}
            transition={{ duration: c.dur, delay: c.delay, repeat: Infinity, ease: "easeOut" }}
          >
            {c.isDollar ? "$" : "●"}
          </motion.div>
        ))}
        {/* Base glow */}
        <motion.div
          style={{
            position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)",
            width: 60, height: 30,
            background: "radial-gradient(ellipse, #10b98130, transparent 70%)",
          }}
          animate={{ opacity: [0.5, 1, 0.5], scaleX: [0.8, 1.2, 0.8] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </div>
    );
  }

  if (id === "profile") {
    // ✨ Blue sparkle stars scattered around the icon
    const stars = Array.from({ length: 10 }, (_, i) => ({
      x: 5 + i * 10,
      y: 10 + (i % 4) * 22,
      delay: (i * 0.3) % 2.8,
      size: 2 + (i % 3),
      color: i % 2 === 0 ? "#3b82f6" : "#a78bfa",
    }));
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 20, overflow: "hidden" }}>
        {stars.map((s, i) => (
          <motion.div
            key={i}
            style={{
              position: "absolute", top: `${s.y}%`, left: `${s.x}%`,
              width: s.size, height: s.size, borderRadius: "50%",
              background: s.color,
              boxShadow: `0 0 6px ${s.color}, 0 0 12px ${s.color}60`,
            }}
            animate={{ scale: [0, 1.8, 0], opacity: [0, 1, 0], y: [0, -8, -18] }}
            transition={{ duration: 1.6 + (i % 3) * 0.4, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </div>
    );
  }

  return null;
}

// ─── Section tooltip card ─────────────────────────────────────────────────────
function SectionCard({ section, rect, index, total, onNext, onSkip }: {
  section: typeof SECTIONS[number];
  rect: DOMRect | null;
  index: number; total: number;
  onNext: () => void; onSkip: () => void;
}) {
  const isLast = index === total - 1;
  const sidebarW = 272;
  const cardW = 308;
  let left: number;
  let top: number;

  if (rect && rect.width > 0 && window.innerWidth >= 1024) {
    left = sidebarW + 20;
    top  = Math.max(80, Math.min(rect.top + rect.height / 2 - 90, window.innerHeight - 280));
  } else {
    left = Math.max(16, (window.innerWidth - cardW) / 2);
    if (rect && rect.top > window.innerHeight * 0.6) {
      top = Math.max(80, Math.round(window.innerHeight * 0.22));
    } else {
      top = Math.max(80, window.innerHeight / 2 - 130);
    }
  }

  return (
    <motion.div
      key={section.id}
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -8 }}
      transition={{ type: "spring", stiffness: 440, damping: 30 }}
      style={{ position: "fixed", top, left, width: cardW, zIndex: 170 }}
    >
      {/* Themed particle effects — float above the card */}
      <div style={{ position: "absolute", inset: 0, zIndex: 30, pointerEvents: "none" }}>
        <SectionParticles id={section.id} color={section.color} />
      </div>

      {/* Soft glow border — pulses gently, no spinning */}
      <motion.div
        style={{
          position: "absolute", inset: -1, borderRadius: 22, zIndex: 0,
          background: `linear-gradient(135deg, ${section.color}60, ${section.color}10, ${section.color}40)`,
        }}
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Card body */}
      <div style={{
        position: "relative", zIndex: 1, borderRadius: 21, overflow: "hidden",
        background: "rgba(7,13,26,0.97)",
        boxShadow: `0 20px 50px rgba(0,0,0,0.7), 0 0 40px ${section.glowDim}, inset 0 1px 0 rgba(255,255,255,0.05)`,
        backdropFilter: "blur(28px)",
        padding: "18px 20px 16px",
      }}>

        {/* Shimmer sweep */}
        <motion.div
          style={{
            position: "absolute", top: 0, width: 60, height: "100%",
            background: `linear-gradient(90deg, transparent, ${section.color}0e, transparent)`,
            transform: "skewX(-16deg)", pointerEvents: "none", zIndex: 0,
          }}
          initial={{ left: "-20%" }}
          animate={{ left: "130%" }}
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>

          {/* Header row */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>

            {/* Icon */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 22, delay: 0.06 }}
              style={{
                width: 42, height: 42, borderRadius: 14, flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: `linear-gradient(135deg, ${section.color}28, ${section.color}0a)`,
                border: `1px solid ${section.color}45`,
                boxShadow: `0 0 18px ${section.glowDim}, inset 0 1px 0 ${section.color}20`,
              }}
            >
              <section.Icon style={{ width: 18, height: 18, color: section.color, filter: `drop-shadow(0 0 5px ${section.color}90)` }} />
            </motion.div>

            {/* Text */}
            <div style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                <span style={{ fontWeight: 700, fontSize: 14.5, color: "white", letterSpacing: "-0.018em" }}>
                  {section.title}
                </span>
                <span style={{ fontSize: 14 }}>{section.badge}</span>
              </div>
              <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.48)", lineHeight: 1.65, margin: 0 }}>
                {section.desc}
              </p>
            </div>
          </div>

          {/* Chips */}
          <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
            {section.chips.map((chip) => (
              <span
                key={chip}
                style={{
                  fontSize: 10.5, fontWeight: 600, padding: "3px 9px", borderRadius: 20,
                  background: `${section.color}12`, border: `1px solid ${section.color}28`,
                  color: `${section.color}dd`, letterSpacing: "0.01em",
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: `linear-gradient(90deg, ${section.color}28, transparent)`, marginBottom: 12 }} />

          {/* Footer */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>

            {/* Progress dots */}
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              {Array.from({ length: total }, (_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    width: i === index ? 22 : 6,
                    background: i === index ? section.color : "rgba(255,255,255,0.16)",
                  }}
                  transition={{ duration: 0.28 }}
                  style={{
                    height: 5, borderRadius: 3,
                    boxShadow: i === index ? `0 0 7px ${section.color}70` : "none",
                  }}
                />
              ))}
            </div>

            {/* Buttons */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                onClick={onSkip}
                style={{ fontSize: 11.5, color: "rgba(255,255,255,0.26)", padding: "4px 6px", cursor: "pointer", background: "none", border: "none" }}
              >
                Skip
              </button>

              <motion.button
                onClick={onNext}
                whileTap={{ scale: 0.93 }}
                whileHover={{ scale: 1.04, boxShadow: `0 8px 26px ${section.glowDim}` }}
                style={{
                  position: "relative", overflow: "hidden",
                  display: "flex", alignItems: "center", gap: 5,
                  padding: "9px 18px", borderRadius: 50,
                  background: `linear-gradient(135deg, ${section.color}, ${section.color}c0)`,
                  color: "white", fontWeight: 700, fontSize: 12.5,
                  border: "none", cursor: "pointer",
                  boxShadow: `0 4px 16px ${section.glowDim}`,
                  letterSpacing: "-0.01em",
                }}
              >
                <motion.div
                  style={{
                    position: "absolute", top: 0, width: 32, height: "100%",
                    background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)",
                    transform: "skewX(-16deg)",
                  }}
                  initial={{ left: "-50%" }}
                  animate={{ left: "140%" }}
                  transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2.8 }}
                />
                {isLast ? "Meet WinWi AI" : "Got it"}
                <ChevronRight style={{ width: 13, height: 13 }} />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Welcome screen ───────────────────────────────────────────────────────────
function WelcomeScreen({ name, onStart, onSkip }: { name?: string; onStart: () => void; onSkip: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: -18 }}
      transition={{ type: "spring", stiffness: 340, damping: 26 }}
      style={{
        position: "fixed",
        inset: 0,
        margin: "auto",
        width: "min(390px, 88vw)",
        height: "fit-content",
        zIndex: 170,
        background: "rgba(5,11,22,0.98)",
        border: "1px solid rgba(52,211,153,0.22)",
        borderRadius: 30, padding: "38px 34px",
        boxShadow: "0 40px 90px rgba(0,0,0,0.75), 0 0 70px rgba(16,185,129,0.08)",
        backdropFilter: "blur(40px)", textAlign: "center",
      }}
    >
      <motion.div
        initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.08 }}
        style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}
      >
        <div style={{
          width: 68, height: 68, borderRadius: 20,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(13,148,136,0.1))",
          border: "1px solid rgba(16,185,129,0.3)",
          boxShadow: "0 0 32px rgba(16,185,129,0.22)",
        }}>
          <WinWiLogo size={40} />
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
        <p style={{ fontSize: 11, letterSpacing: "0.2em", color: "rgba(52,211,153,0.72)", textTransform: "uppercase", fontWeight: 700, marginBottom: 10 }}>
          Welcome to WinWi
        </p>
        <h2 style={{ fontWeight: 800, fontSize: "clamp(1.5rem, 5vw, 1.9rem)", color: "white", letterSpacing: "-0.035em", lineHeight: 1.18, marginBottom: 12 }}>
          {name ? `Hey ${name},` : "Welcome,"}{" "}
          <span style={{ color: "#34d399" }}>let's get<br />you started</span>
        </h2>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.42)", lineHeight: 1.65, marginBottom: 30 }}>
          Quick 30-second tour — then we'll reveal something special.
        </p>
        <motion.button
          onClick={onStart}
          whileTap={{ scale: 0.96 }}
          whileHover={{ scale: 1.03, boxShadow: "0 8px 32px rgba(16,185,129,0.4)" }}
          style={{
            width: "100%", padding: "15px 0", borderRadius: 18,
            background: "linear-gradient(135deg, #10b981, #0d9488)",
            color: "white", fontWeight: 700, fontSize: 14.5,
            cursor: "pointer", border: "none",
            boxShadow: "0 4px 22px rgba(16,185,129,0.28)",
          }}
        >
          Start the Tour →
        </motion.button>
        <button
          onClick={onSkip}
          style={{ marginTop: 14, fontSize: 12, color: "rgba(255,255,255,0.28)", cursor: "pointer", background: "none", border: "none" }}
        >
          Skip introduction
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function OnboardingTour({
  step, name, onNext, onSkip,
}: {
  step: number | null;
  name?: string;
  onNext: () => void;
  onSkip: () => void;
}) {
  const [aiPhase, setAiPhase]       = useState<AiPhase>("idle");
  const [showImpact, setShowImpact] = useState(false);
  const [cornerPos, setCornerPos]   = useState({ x: 0, y: 0 });
  const [sectionRect, setSectionRect] = useState<DOMRect | null>(null);
  const soundRef = useRef(false);

  const sectionIdx = step !== null && step >= 1 && step <= 3 ? step - 1 : -1;
  const section    = sectionIdx >= 0 ? SECTIONS[sectionIdx] : null;
  const isAiStep   = step === 4;

  // ── Track nav element rect whenever active section changes ────────────────
  // Uses querySelectorAll so on mobile we find the visible BottomNav item,
  // not the hidden (0-width) Sidebar item which appears first in the DOM.
  useEffect(() => {
    if (!section) { setSectionRect(null); return; }
    const update = () => {
      const els = document.querySelectorAll(`[data-onboarding="${section.id}"]`);
      let best: DOMRect | null = null;
      els.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4 && (!best || r.width * r.height > best.width * best.height)) {
          best = r;
        }
      });
      setSectionRect(best);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [section?.id]);

  // ── AI reveal sequence ────────────────────────────────────────────────────
  useEffect(() => {
    if (!isAiStep) {
      setAiPhase("idle"); setShowImpact(false); soundRef.current = false; return;
    }
    const w = window.innerWidth; const h = window.innerHeight;
    // Target the AI button's centre. Mobile: bottom-24(96px) right-4(16px), btn 56px.
    // Desktop (lg): bottom-8(32px) right-6(24px), btn 56px (28px radius each side).
    const isMobile = w < 1024;
    const btnCenterX = w - (isMobile ? 16 + 28 : 24 + 28);
    const btnCenterY = h - (isMobile ? 96 + 28 : 32 + 28);
    setCornerPos({ x: btnCenterX - w / 2, y: btnCenterY - h / 2 });
    if (!soundRef.current) { soundRef.current = true; playMagicalReveal(); }
    setAiPhase("center");
    const t1 = setTimeout(() => setAiPhase("travel"), 1800);
    const t2 = setTimeout(() => { setAiPhase("impact"); setShowImpact(true); playImpactSound(); }, 2900);
    const t3 = setTimeout(() => setAiPhase("text"), 3400);
    const t4 = setTimeout(() => onSkip(), 5800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, [isAiStep]);

  // AI particles config
  const floatParticles = Array.from({ length: 24 }, (_, i) => ({
    angle: i * 15, distance: 85 + (i % 3) * 30, delay: i * 0.09,
    color: i % 3 === 0 ? "#34d399" : i % 3 === 1 ? "#67e8f9" : "rgba(255,255,255,0.65)",
    size: 3 + (i % 4) * 2.5,
  }));
  const orbitalDots = [
    { radius: 68, period: 3.8, size: 5, color: "#34d399", startAngle: 0   },
    { radius: 68, period: 3.8, size: 3, color: "#67e8f9", startAngle: 120 },
    { radius: 68, period: 3.8, size: 4, color: "#a78bfa", startAngle: 240 },
    { radius: 96, period: 6.8, size: 4, color: "#34d399", startAngle: 60  },
    { radius: 96, period: 6.8, size: 3, color: "#f0abfc", startAngle: 200 },
  ];

  if (step === null) return null;

  // ── Background overlay strategy ───────────────────────────────────────────
  // Steps 1-3 (section highlights): backdrop sits BELOW sidebar (z-index 35 < 40)
  //   → sidebar stays fully visible; the main content + header are dimmed.
  //   The NavRing at z-index 45 (above sidebar 40) draws the glow ring.
  // Step 0 (welcome) + step 4 (AI reveal): full-screen dark backdrop.
  const isSectionStep  = step >= 1 && step <= 3;
  const backdropZIndex = isSectionStep ? 35 : 160;
  const backdropAlpha  = isAiStep ? 0.94 : step === 0 ? 0.88 : 0.68;

  return (
    <>
      {/* ── Backdrop ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {step !== null && (
          <motion.div
            key={`backdrop-${isSectionStep ? "dim" : "full"}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, background: `rgba(0,0,0,${backdropAlpha})` }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            style={{ position: "fixed", inset: 0, zIndex: backdropZIndex, pointerEvents: "none" }}
          />
        )}
      </AnimatePresence>

      {/* ── Section steps: tap anywhere to advance ───────────────────────── */}
      {/* Sits above sidebar(z-40)/bottom-nav(z-50)/ring(z-55) but below card(z-170) */}
      {isSectionStep && (
        <div
          onClick={onNext}
          style={{ position: "fixed", inset: 0, zIndex: 62, cursor: "pointer" }}
        />
      )}

      {/* ── Close / skip button ───────────────────────────────────────────── */}
      <AnimatePresence>
        {step !== null && !isAiStep && (
          <motion.button
            key="close-btn"
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            onClick={onSkip}
            whileTap={{ scale: 0.88 }}
            style={{
              position: "fixed", top: 16, right: 16, zIndex: 175,
              width: 32, height: 32, borderRadius: 10,
              background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)",
              display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
            }}
          >
            <X style={{ width: 14, height: 14, color: "rgba(255,255,255,0.45)" }} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Step 0: Welcome ──────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {step === 0 && <WelcomeScreen key="welcome" name={name} onStart={onNext} onSkip={onSkip} />}
      </AnimatePresence>

      {/* ── Steps 1-3: Section highlight ring + tooltip card ─────────────── */}
      <AnimatePresence mode="sync">
        {section && (
          <>
            {/* Glow ring around the highlighted nav item */}
            {sectionRect && (
              <NavRing key={`ring-${section.id}`} rect={sectionRect} color={section.color} glow={section.glow} />
            )}
            {/* Tooltip card — floats to the right on desktop, centred on mobile */}
            <SectionCard
              key={`card-${section.id}`}
              section={section}
              rect={sectionRect}
              index={sectionIdx}
              total={SECTIONS.length}
              onNext={onNext}
              onSkip={onSkip}
            />
          </>
        )}
      </AnimatePresence>

      {/* ── Step 4: AI cinematic reveal ───────────────────────────────────── */}
      <AnimatePresence>
        {isAiStep && aiPhase !== "idle" && (
          <>
            {/* "Introducing…" label */}
            <AnimatePresence>
              {aiPhase === "center" && (
                <motion.p key="teaser"
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 0.55, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.6 }}
                  style={{
                    position: "fixed", top: "calc(50% - 168px)", left: "50%",
                    transform: "translateX(-50%)", zIndex: 202,
                    fontSize: 11, letterSpacing: "0.22em",
                    color: "rgba(52,211,153,0.7)", textTransform: "uppercase", fontWeight: 700,
                    whiteSpace: "nowrap", textShadow: "0 0 20px rgba(52,211,153,0.45)",
                    pointerEvents: "none",
                  }}
                >
                  Introducing Your AI Assistant
                </motion.p>
              )}
            </AnimatePresence>

            {/* AI orb */}
            <motion.div key="ai-orb"
              style={{ position: "fixed", left: "50%", top: "50%", width: 180, height: 180, marginLeft: -90, marginTop: -90, zIndex: 200, pointerEvents: "none" }}
              initial={{ scale: 0, opacity: 0, x: 0, y: 0 }}
              animate={
                aiPhase === "center"
                  ? { scale: 1, opacity: 1, x: 0, y: 0 }
                  : { scale: 0.36, opacity: 1, x: cornerPos.x, y: cornerPos.y }
              }
              transition={
                aiPhase === "travel"
                  ? { type: "spring", stiffness: 105, damping: 21, mass: 1.2 }
                  : { type: "spring", stiffness: 250, damping: 22 }
              }
            >
              {[1.0, 1.45, 1.95].map((s, i) => (
                <motion.div key={i}
                  style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `1px solid rgba(52,211,153,${0.38 - i * 0.1})`, pointerEvents: "none" }}
                  animate={{ scale: [s, s + 0.16, s], opacity: [0.65, 0.28, 0.65] }}
                  transition={{ duration: 2.6 + i * 0.5, repeat: Infinity, delay: i * 0.4 }}
                />
              ))}
              <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.2) 0%, rgba(13,148,136,0.06) 60%, transparent 100%)", filter: "blur(12px)" }} />
              <div style={{
                position: "absolute", inset: 0, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "radial-gradient(circle at 38% 35%, rgba(52,211,153,0.2) 0%, rgba(7,13,26,0.98) 65%)",
                border: "1.5px solid rgba(52,211,153,0.38)",
                boxShadow: "0 0 48px rgba(16,185,129,0.5), 0 0 100px rgba(16,185,129,0.18), inset 0 0 36px rgba(16,185,129,0.07)",
              }}>
                <motion.div
                  animate={{ y: [-6, 6, -6] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <div style={{
                    width: 66, height: 66, borderRadius: 20,
                    background: "linear-gradient(135deg, rgba(16,185,129,0.25), rgba(13,148,136,0.12))",
                    border: "1px solid rgba(52,211,153,0.42)",
                    boxShadow: "0 0 28px rgba(16,185,129,0.45)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <WinWiLogo size={38} />
                  </div>
                </motion.div>
              </div>
              {aiPhase === "center" && orbitalDots.map((d, i) => <OrbitalDot key={i} {...d} />)}
              {aiPhase === "center" && floatParticles.map((p, i) => <FloatParticle key={i} {...p} />)}
              {aiPhase === "center" && (
                <>
                  <motion.div
                    style={{ position: "absolute", inset: -14, borderRadius: "50%", border: "1px dashed rgba(52,211,153,0.22)", borderTopColor: "rgba(52,211,153,0.72)", pointerEvents: "none" }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: "linear" }}
                  />
                  <motion.div
                    style={{ position: "absolute", inset: -30, borderRadius: "50%", border: "1px dashed rgba(103,232,249,0.14)", borderBottomColor: "rgba(103,232,249,0.5)", pointerEvents: "none" }}
                    animate={{ rotate: -360 }}
                    transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                  />
                </>
              )}
            </motion.div>

            {/* Impact burst */}
            <AnimatePresence>
              {showImpact && (
                <motion.div key="impact"
                  style={{
                    position: "fixed", left: "50%", top: "50%",
                    marginLeft: cornerPos.x - 55,
                    marginTop: cornerPos.y - 55,
                    width: 110, height: 110, zIndex: 200, pointerEvents: "none",
                  }}
                >
                  {[0, 0.09, 0.2].map((d, i) => <ImpactRing key={i} delay={d} />)}
                  {Array.from({ length: 8 }, (_, i) => {
                    const angle = (i / 8) * Math.PI * 2;
                    return (
                      <motion.div key={i}
                        style={{ position: "absolute", width: 5, height: 5, borderRadius: "50%", left: "50%", top: "50%", marginLeft: -2.5, marginTop: -2.5, background: "#34d399", boxShadow: "0 0 8px #34d399" }}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: Math.cos(angle) * 62, y: Math.sin(angle) * 62, opacity: 0, scale: 0 }}
                        transition={{ duration: 0.75, delay: 0.04, ease: "easeOut" }}
                      />
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Text reveal */}
            <AnimatePresence>
              {aiPhase === "text" && <CinematicText key="text" />}
            </AnimatePresence>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export const EARN_TARGET_ID = "onboarding-earn-target";
