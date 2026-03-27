import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Bot } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

const LOGOS = [
  {
    id: "paypal",
    src: `${BASE}logos/paypal.jpg`,
    label: "PayPal",
    glow: "rgba(0,112,204,0.65)",
    border: "rgba(0,112,204,0.40)",
  },
  {
    id: "bitcoin",
    src: `${BASE}logos/bitcoin.jpg`,
    label: "Bitcoin",
    glow: "rgba(247,147,26,0.65)",
    border: "rgba(247,147,26,0.40)",
  },
  {
    id: "cwallet",
    src: `${BASE}logos/cwallet.png`,
    label: "CWallet",
    glow: "rgba(100,220,130,0.60)",
    border: "rgba(100,220,130,0.35)",
  },
  {
    id: "visa",
    src: `${BASE}logos/visa.jpg`,
    label: "Visa",
    glow: "rgba(70,100,255,0.55)",
    border: "rgba(70,100,255,0.30)",
  },
];

// kx / ky = 4-keyframe paths for fully random swipe directions per logo
// values are pixel offsets from origin — each logo follows a unique curved route
const SLOTS = [
  {
    li: 0, x: -1, y:  7, size: 72, depth: 0.14, opacity: 0.70, dur:  9, del:  0,
    kx: [0,  28, -18,  10, 0], ky: [0, -20,  14,  -8, 0],
  },
  {
    li: 2, x:  5, y: 19, size: 58, depth: 0.09, opacity: 0.55, dur: 12, del: -2,
    kx: [0, -22,  14, -30, 0], ky: [0,  12, -18,   6, 0],
  },
  {
    li: 1, x: -2, y: 30, size: 46, depth: 0.06, opacity: 0.38, dur: 14, del: -5,
    kx: [0,  18, -10,  24, 0], ky: [0,  16,  -8,  12, 0],
  },
  {
    li: 1, x: 84, y:  6, size: 76, depth: 0.18, opacity: 0.72, dur: 10, del: -3,
    kx: [0, -30,  12, -20, 0], ky: [0, -18,  22, -10, 0],
  },
  {
    li: 3, x: 79, y: 19, size: 60, depth: 0.11, opacity: 0.56, dur: 11, del: -6,
    kx: [0,  20, -14,  26, 0], ky: [0,  14, -20,   8, 0],
  },
  {
    li: 0, x: 85, y: 31, size: 46, depth: 0.07, opacity: 0.38, dur: 13, del: -9,
    kx: [0, -16,  22, -10, 0], ky: [0, -12,  18, -16, 0],
  },
  {
    li: 2, x: 22, y:  5, size: 44, depth: 0.05, opacity: 0.28, dur: 15, del: -1,
    kx: [0,  24, -16,  18, 0], ky: [0,  10, -14,   6, 0],
  },
  {
    li: 3, x: 64, y:  4, size: 44, depth: 0.05, opacity: 0.28, dur: 13, del: -4,
    kx: [0, -18,  10, -24, 0], ky: [0, -10,  16, -12, 0],
  },
];

function LogoCard({
  slot,
  mouseX,
  mouseY,
}: {
  slot: typeof SLOTS[number];
  mouseX: ReturnType<typeof useSpring>;
  mouseY: ReturnType<typeof useSpring>;
}) {
  const logo = LOGOS[slot.li];
  const range = slot.depth * 40;
  const px = useTransform(mouseX, [-1, 1], [-range, range]);
  const py = useTransform(mouseY, [-1, 1], [-range, range]);

  return (
    <motion.div
      className="absolute"
      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: slot.opacity, scale: 1 }}
      transition={{ duration: 1.3, delay: slot.li * 0.18, ease: [0.34, 1.56, 0.64, 1] }}
    >
      {/* Mouse parallax */}
      <motion.div style={{ x: px, y: py }}>
        {/* Random-path swipe drift */}
        <motion.div
          animate={{ x: slot.kx, y: slot.ky }}
          transition={{
            duration: slot.dur,
            delay: slot.del,
            repeat: Infinity,
            ease: "easeInOut",
            times: [0, 0.25, 0.5, 0.75, 1],
          }}
        >
          {/* Hover interactive card */}
          <motion.div
            className="relative cursor-pointer"
            whileHover={{ scale: 1.22, opacity: 1 }}
            whileTap={{ scale: 1.08 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
          >
            {/* Glow on hover */}
            <motion.div
              className="absolute -inset-2 rounded-2xl pointer-events-none"
              initial={{ opacity: 0 }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              style={{ boxShadow: `0 0 28px 8px ${logo.glow}`, borderRadius: 20 }}
            />

            {/* Glass card */}
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                width: slot.size,
                height: slot.size,
                background: "rgba(255,255,255,0.07)",
                border: `1.5px solid ${logo.border}`,
                backdropFilter: "blur(10px)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.40)",
              }}
            >
              <img
                src={logo.src}
                alt={logo.label}
                className="w-full h-full object-cover"
                draggable={false}
              />
            </div>

            {/* Ripple on hover */}
            <motion.div
              className="absolute inset-0 rounded-2xl border-2 pointer-events-none"
              style={{ borderColor: logo.border }}
              initial={{ scale: 1, opacity: 0 }}
              whileHover={{ scale: 1.55, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />

            {/* Tooltip */}
            <motion.div
              className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap pointer-events-none z-10"
              style={{
                background: "rgba(8,10,22,0.90)",
                border: `1px solid ${logo.border}`,
                color: "#f1f5f9",
                backdropFilter: "blur(8px)",
              }}
              initial={{ opacity: 0, y: -4, scale: 0.85 }}
              whileHover={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.15 }}
            >
              {logo.label}
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

// ── Floating AI chip — lives in the hero alongside payment logos ──────────────
const AI_LINES_CHIP = [
  "Finding best offers…",
  "Analyzing your region…",
  "Checking offer quality…",
  "Detecting IP signals…",
  "Matching top payouts…",
];

function AIFloatingCard({
  mouseX,
  mouseY,
}: {
  mouseX: ReturnType<typeof useSpring>;
  mouseY: ReturnType<typeof useSpring>;
}) {
  const px = useTransform(mouseX, [-1, 1], [-8, 8]);
  const py = useTransform(mouseY, [-1, 1], [-5, 5]);

  return (
    <motion.div
      className="absolute"
      style={{ left: "50%", top: "72%", x: "-50%" }}
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 0.9, y: 0, scale: 1 }}
      transition={{ duration: 1.0, delay: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <motion.div style={{ x: px, y: py }}>
        <motion.div
          animate={{ y: [0, -9, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.div
            className="relative cursor-default"
            whileHover={{ scale: 1.08, opacity: 1 }}
            transition={{ type: "spring", stiffness: 340, damping: 22 }}
          >
            {/* Outer glow on hover */}
            <motion.div
              className="absolute -inset-2 rounded-2xl pointer-events-none"
              initial={{ opacity: 0 }}
              whileHover={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              style={{ boxShadow: "0 0 32px 10px rgba(34,197,94,0.30)", borderRadius: 20 }}
            />

            {/* Glass card */}
            <div
              style={{
                width: 172, borderRadius: 18, padding: "11px 14px",
                background: "rgba(7,13,26,0.82)",
                border: "1.5px solid rgba(34,197,94,0.38)",
                backdropFilter: "blur(14px)",
                boxShadow: "0 8px 36px rgba(0,0,0,0.45), 0 0 0 1px rgba(34,197,94,0.10)",
              }}
            >
              {/* Header row */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                {/* Orb */}
                <motion.div
                  style={{
                    width: 28, height: 28, borderRadius: 10, flexShrink: 0,
                    background: "radial-gradient(circle at 38% 32%, rgba(52,211,153,0.95), rgba(16,185,129,0.6))",
                    boxShadow: "0 0 14px rgba(34,197,94,0.50)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Bot style={{ width: 14, height: 14, color: "white" }} />
                </motion.div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "#22c55e", letterSpacing: "0.04em" }}>WinWi AI</div>
                  <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.38)", marginTop: 1 }}>Smart Assistant</div>
                </div>
                {/* Live dot */}
                <motion.div
                  style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", marginLeft: "auto", boxShadow: "0 0 6px #22c55e" }}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                />
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: "rgba(34,197,94,0.14)", marginBottom: 7 }} />

              {/* Rotating status lines */}
              <RotatingLines lines={AI_LINES_CHIP} />
            </div>

            {/* Ripple */}
            <motion.div
              className="absolute inset-0 rounded-2xl border-2 pointer-events-none"
              style={{ borderColor: "rgba(34,197,94,0.45)" }}
              initial={{ scale: 1, opacity: 0 }}
              whileHover={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

function RotatingLines({ lines }: { lines: string[] }) {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let fadeTimeout: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setVisible(false);
      fadeTimeout = setTimeout(() => {
        setIdx((p) => (p + 1) % lines.length);
        setVisible(true);
      }, 350);
    }, 2600);
    return () => { clearInterval(t); clearTimeout(fadeTimeout); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ minHeight: 16, overflow: "hidden" }}>
      <motion.div
        key={idx}
        animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : -4 }}
        transition={{ duration: 0.28 }}
        style={{ display: "flex", alignItems: "center", gap: 5 }}
      >
        <div style={{ display: "flex", gap: 2 }}>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              style={{ width: 3, height: 3, borderRadius: "50%", background: "#22c55e" }}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.28 }}
            />
          ))}
        </div>
        <span style={{ fontSize: 10.5, color: "rgba(255,255,255,0.62)", fontWeight: 600 }}>
          {lines[idx]}
        </span>
      </motion.div>
    </div>
  );
}

export function PaymentBgAnimation({ showAICard = false }: { showAICard?: boolean }) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mouseX = useSpring(rawX, { stiffness: 45, damping: 28 });
  const mouseY = useSpring(rawY, { stiffness: 45, damping: 28 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Fade out logos as user scrolls — gone by 320px scroll
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 200, 320], [1, 0.35, 0]);
  const pointerNone = useTransform(scrollY, (v) => (v > 150 ? "none" : "auto"));

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      rawX.set((e.clientX - rect.left - rect.width / 2) / (rect.width / 2));
      rawY.set((e.clientY - rect.top - rect.height / 2) / (rect.height / 2));
    };
    const onLeave = () => { rawX.set(0); rawY.set(0); };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [rawX, rawY]);

  return (
    <motion.div
      ref={containerRef}
      aria-hidden
      className="fixed inset-0 overflow-hidden"
      style={{ zIndex: 1, opacity, pointerEvents: pointerNone }}
    >
      {SLOTS.map((slot, i) => (
        <LogoCard key={i} slot={slot} mouseX={mouseX} mouseY={mouseY} />
      ))}
      {showAICard && <AIFloatingCard mouseX={mouseX} mouseY={mouseY} />}
    </motion.div>
  );
}
