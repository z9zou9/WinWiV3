import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, ShieldAlert, ShieldCheck, Shield, Loader2, CornerDownLeft, Sparkles, ChevronLeft } from "lucide-react";
import { WinWiLogo } from "./WinWiLogo";

// ─── Sound engine (Web Audio API — no files needed) ───────────────────────────
function useAISound() {
  const acRef = useRef<AudioContext | null>(null);
  const getAc = () => {
    if (!acRef.current || acRef.current.state === "closed") acRef.current = new AudioContext();
    if (acRef.current.state === "suspended") acRef.current.resume();
    return acRef.current;
  };

  const playOpen = useCallback(() => {
    try {
      const ac = getAc(); const t = ac.currentTime;
      // Two ascending sine tones — soft rising chime
      ([[392, 0, 0.14, 0.12], [587, 0.1, 0.22, 0.16], [784, 0.2, 0.3, 0.1]] as [number,number,number,number][]).forEach(([freq, start, dur, pk]) => {
        const osc = ac.createOscillator(); const g = ac.createGain();
        osc.connect(g); g.connect(ac.destination);
        osc.type = "sine"; osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t + start);
        g.gain.linearRampToValueAtTime(pk, t + start + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
        osc.start(t + start); osc.stop(t + start + dur + 0.01);
      });
    } catch {}
  }, []);

  const playClose = useCallback(() => {
    try {
      const ac = getAc(); const t = ac.currentTime;
      // Single descending tone
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.connect(g); g.connect(ac.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.22);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.start(t); osc.stop(t + 0.26);
    } catch {}
  }, []);

  const playClick = useCallback(() => {
    try {
      const ac = getAc(); const t = ac.currentTime;
      const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.04), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.25 * (1 - i / d.length);
      const src = ac.createBufferSource(); const g = ac.createGain();
      const flt = ac.createBiquadFilter(); flt.type = "highpass"; flt.frequency.value = 1200;
      src.buffer = buf; src.connect(flt); flt.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      src.start(t);
    } catch {}
  }, []);

  return { playOpen, playClose, playClick };
}

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");

interface IpCheckData {
  ip: string;
  maskedIp: string;
  score: number;
  risk: "low" | "medium" | "high";
  vpnStatus: "Clean" | "Detected";
  isVpn: boolean;
  isProxy: boolean;
  isTor: boolean;
  isDatacenter: boolean;
  country: string;
  countryCode: string;
  city: string;
  error?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  ipCheck?: IpCheckData;
  model?: "gemini" | "llama4";
  feedback?: "up" | "down";
}

interface UserContext {
  balance: number;
  totalEarned: number;
  recentConversionsCount: number;
  pendingWithdrawalsCount: number;
  country: string;
  countryCode: string;
  city: string;
  isp: string;
  isProxy: boolean;
  isHosting: boolean;
  isMobile: boolean;
  riskScore: "low" | "medium" | "high";
  riskReason: string;
  ip: string;
  error?: string;
}

const QUICK_ACTIONS = [
  { icon: "⚡", label: "Fastest earning", msg: "What's the fastest way to earn right now for my country and device?" },
  { icon: "🌍", label: "Best for my country", msg: "Which offerwalls and offers work best for my country and device?" },
  { icon: "🛡️", label: "Safest offers", msg: "Which offers are safest and most reliable to complete without denials?" },
  { icon: "❓", label: "Reward didn't credit", msg: "My reward didn't credit after completing an offer. Why and what can I do?" },
  { icon: "💰", label: "How to cash out", msg: "How do I withdraw my balance? What are the minimums and how long does it take?" },
  { icon: "📡", label: "Check my IP", msg: "__IP_CHECK__" },
];

const FLAG = (code: string) => `https://flagcdn.com/32x24/${code.toLowerCase()}.png`;

const GLASS = {
  panel: {
    background: "rgba(10, 15, 30, 0.82)",
    backdropFilter: "blur(40px) saturate(180%)",
    WebkitBackdropFilter: "blur(40px) saturate(180%)",
    border: "1px solid rgba(255,255,255,0.09)",
    boxShadow: "0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.08)",
  },
  card: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    backdropFilter: "blur(12px)",
  },
  input: {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
  },
  userBubble: {
    background: "linear-gradient(135deg, #10b981 0%, #0d9488 100%)",
    boxShadow: "0 4px 20px rgba(16,185,129,0.3)",
  },
  aiBubble: {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.08)",
    backdropFilter: "blur(16px)",
  },
};

function detectDevice(): { label: string; isMobile: boolean } {
  const ua = navigator.userAgent;
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  if (/iPad/i.test(ua)) return { label: "iPad", isMobile: true };
  if (/iPhone/i.test(ua)) return { label: "iPhone", isMobile: true };
  if (/Android/i.test(ua)) return { label: "Android", isMobile: true };
  return { label: isMobile ? "Mobile" : "Desktop", isMobile };
}

function RiskPill({ score }: { score: "low" | "medium" | "high" }) {
  const cfg = {
    low: { color: "#34d399", bg: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.25)", icon: ShieldCheck, label: "Low risk" },
    medium: { color: "#fbbf24", bg: "rgba(251,191,36,0.1)", border: "rgba(251,191,36,0.2)", icon: Shield, label: "Medium risk" },
    high: { color: "#f87171", bg: "rgba(248,113,113,0.1)", border: "rgba(248,113,113,0.2)", icon: ShieldAlert, label: "High risk" },
  }[score];
  const Icon = cfg.icon;
  return (
    <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
      className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold flex-shrink-0">
      <Icon className="w-3 h-3" />
      {cfg.label}
    </div>
  );
}

// ── Score color by zone ───────────────────────────────────────────────────────
function scoreColor(s: number) {
  if (s <= 25) return "#34d399";
  if (s <= 50) return "#fbbf24";
  return "#f87171";
}
function scoreGlow(s: number) {
  if (s <= 25) return "rgba(52,211,153,0.55)";
  if (s <= 50) return "rgba(251,191,36,0.55)";
  return "rgba(248,113,113,0.55)";
}
function scoreLabel(s: number) {
  if (s <= 25) return "Low risk";
  if (s <= 50) return "Medium risk";
  return "High risk";
}

// ── Polished animated score ring ──────────────────────────────────────────────
function MiniRing({ score }: { score: number }) {
  const R = 28, SW = 5, SIZE = 72;
  const circ = 2 * Math.PI * R;
  const cx = SIZE / 2, cy = SIZE / 2;

  const [displayed, setDisplayed] = useState(0);
  const [fillOffset, setFillOffset] = useState(circ);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");

  useEffect(() => {
    setDisplayed(0);
    setFillOffset(circ);
    setPhase("idle");
    const DURATION = 1600;
    let raf: number;
    const delay = setTimeout(() => {
      setPhase("running");
      const t0 = performance.now();
      function tick(now: number) {
        const p = Math.min((now - t0) / DURATION, 1);
        // Ease-out expo: very fast start, gentle deceleration
        const ease = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        const val = ease * score;
        setDisplayed(Math.round(val));
        setFillOffset(circ * (1 - val / 100));
        if (p < 1) { raf = requestAnimationFrame(tick); }
        else { setDisplayed(score); setFillOffset(circ * (1 - score / 100)); setPhase("done"); }
      }
      raf = requestAnimationFrame(tick);
    }, 250);
    return () => { clearTimeout(delay); cancelAnimationFrame(raf); };
  }, [score, circ]);

  const col = scoreColor(displayed);
  const glow = scoreGlow(displayed);

  // Tip dot: position at the end of the arc
  const arcAngle = (displayed / 100) * 2 * Math.PI - Math.PI / 2;
  const dotX = cx + R * Math.cos(arcAngle);
  const dotY = cy + R * Math.sin(arcAngle);

  // Zone tick marks at 25% and 75% (in SVG rotated -90deg space)
  const tick25Angle = 0.25 * 2 * Math.PI - Math.PI / 2;
  const tick75Angle = 0.75 * 2 * Math.PI - Math.PI / 2;

  return (
    <motion.div
      className="relative flex items-center justify-center flex-shrink-0"
      style={{ width: SIZE, height: SIZE }}
      animate={phase === "done" ? { scale: [1, 1.06, 0.98, 1] } : {}}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {/* Completion pulse ring */}
      {phase === "done" && (
        <motion.div className="absolute inset-0 rounded-full"
          style={{ border: `2px solid ${col}` }}
          initial={{ scale: 0.9, opacity: 0.8 }}
          animate={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        />
      )}

      <svg width={SIZE} height={SIZE} style={{ transform: "rotate(-90deg)", overflow: "visible" }}>
        {/* Track ring */}
        <circle cx={cx} cy={cy} r={R} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth={SW} />

        {/* Subtle zone coloring on track: green (0–25), yellow (25–75), red (75–100) */}
        <circle cx={cx} cy={cy} r={R} fill="none"
          stroke="rgba(52,211,153,0.13)" strokeWidth={SW} strokeLinecap="butt"
          strokeDasharray={`${circ * 0.25} ${circ * 0.75}`} strokeDashoffset={0} />
        <circle cx={cx} cy={cy} r={R} fill="none"
          stroke="rgba(251,191,36,0.10)" strokeWidth={SW} strokeLinecap="butt"
          strokeDasharray={`${circ * 0.50} ${circ * 0.50}`} strokeDashoffset={-circ * 0.25} />
        <circle cx={cx} cy={cy} r={R} fill="none"
          stroke="rgba(248,113,113,0.10)" strokeWidth={SW} strokeLinecap="butt"
          strokeDasharray={`${circ * 0.25} ${circ * 0.75}`} strokeDashoffset={-circ * 0.75} />

        {/* Zone tick marks at 25% and 75% */}
        {[tick25Angle, tick75Angle].map((a, i) => (
          <line key={i}
            x1={cx + (R - SW / 2 - 1) * Math.cos(a)}
            y1={cy + (R - SW / 2 - 1) * Math.sin(a)}
            x2={cx + (R + SW / 2 + 1) * Math.cos(a)}
            y2={cy + (R + SW / 2 + 1) * Math.sin(a)}
            stroke="rgba(255,255,255,0.18)" strokeWidth={1.5} strokeLinecap="round" />
        ))}

        {/* Fill arc */}
        <circle cx={cx} cy={cy} r={R} fill="none"
          stroke={col} strokeWidth={SW} strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`} strokeDashoffset={fillOffset}
          style={{
            filter: `drop-shadow(0 0 4px ${glow}) drop-shadow(0 0 8px ${glow})`,
            transition: "stroke 0.18s ease",
          }} />

        {/* Glowing dot at arc tip — only visible when progress > 2% */}
        {displayed > 2 && (
          <circle cx={dotX} cy={dotY} r={SW / 2 + 0.5} fill={col}
            style={{ filter: `drop-shadow(0 0 4px ${glow}) drop-shadow(0 0 8px ${col})` }} />
        )}
      </svg>

      {/* Center content */}
      <div className="absolute flex flex-col items-center justify-center leading-none select-none">
        <span className="font-black tabular-nums"
          style={{
            fontSize: 16,
            color: col,
            transition: "color 0.18s",
            textShadow: phase === "done" ? `0 0 14px ${glow}` : "none",
          }}>
          {displayed}
        </span>
        <span className="font-bold tabular-nums" style={{ fontSize: 8, color: "rgba(255,255,255,0.28)", marginTop: 1 }}>
          /100
        </span>
      </div>
    </motion.div>
  );
}

// ── IP Check card — matches reference design ──────────────────────────────────
function IpCheckCard({ data }: { data: IpCheckData }) {
  if (data.error && !data.maskedIp) {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl px-3.5 py-2.5 text-[11px] text-white/50" style={GLASS.aiBubble}>
        Could not look up IP: {data.error}
      </motion.div>
    );
  }

  const riskCol = scoreColor(data.score);
  const riskBg = data.score <= 25 ? "rgba(52,211,153,0.12)" : data.score <= 50 ? "rgba(251,191,36,0.1)" : "rgba(248,113,113,0.1)";
  const riskBorder = data.score <= 25 ? "rgba(52,211,153,0.28)" : data.score <= 50 ? "rgba(251,191,36,0.24)" : "rgba(248,113,113,0.24)";
  const riskLbl = scoreLabel(data.score);
  const vpnOk = data.vpnStatus === "Clean";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      className="w-full rounded-2xl overflow-hidden"
      style={{
        background: "rgba(8,12,24,0.92)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 8px 28px rgba(0,0,0,0.5)",
        backdropFilter: "blur(20px)",
      }}>

      {/* ── Header row ── */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2.5"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        {/* Logo + name */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #3b2f9e, #5b3fcf)", border: "1px solid rgba(139,92,246,0.4)" }}>
            <WinWiLogo size={15} />
          </div>
          <div>
            <p className="text-[12px] font-bold text-white leading-tight">WinWi AI</p>
            <p className="text-[9px] text-white/35 leading-tight">Smart offer assistant</p>
          </div>
        </div>

        {/* Risk badge + country */}
        <div className="flex items-center gap-2">
          <div className="rounded-full px-2.5 py-1 text-[10px] font-black"
            style={{ background: riskBg, border: `1px solid ${riskBorder}`, color: riskCol }}>
            {riskLbl}
          </div>
          {data.countryCode && (
            <div className="flex items-center gap-1">
              <img src={FLAG(data.countryCode)} alt={data.country}
                style={{ width: 16, height: 12, objectFit: "cover", borderRadius: 2 }}
                onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
              <span className="text-[9px] text-white/40 font-medium">{data.country} · {data.countryCode}</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="flex items-center px-4 py-3 gap-5">
        {/* IP */}
        <div>
          <p className="text-[8px] text-white/30 uppercase tracking-widest font-bold mb-1">IP Address</p>
          <p className="text-[13px] font-mono font-black text-white/85">{data.maskedIp || data.ip}</p>
        </div>

        {/* VPN */}
        <div>
          <p className="text-[8px] text-white/30 uppercase tracking-widest font-bold mb-1">VPN</p>
          <p className="text-[13px] font-black" style={{ color: vpnOk ? "#34d399" : "#f87171" }}>{data.vpnStatus}</p>
        </div>

        {/* Score ring */}
        <div className="flex flex-col items-center gap-0.5 ml-auto">
          <p className="text-[8px] text-white/30 uppercase tracking-widest font-bold">Risk Score</p>
          <MiniRing score={data.score} />
        </div>
      </div>

      {/* Warning */}
      {(data.isVpn || data.isProxy || data.isTor) && (
        <div className="px-4 pb-3">
          <div className="rounded-xl px-3 py-2 text-[10px] font-medium"
            style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.15)", color: "#fca5a5" }}>
            ⚠️ {data.isTor ? "Tor detected — disable before completing offers." : data.isVpn ? "VPN active — turn it off for offers." : "Proxy detected — may block credits."}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function ContextCard({ ctx }: { ctx: UserContext | null }) {
  if (!ctx) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="mx-3 mb-2 rounded-2xl px-3.5 py-2 flex items-center gap-2" style={GLASS.card}>
        <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin flex-shrink-0" />
        <span className="text-[11px] text-white/40">Loading your profile…</span>
      </motion.div>
    );
  }
  if (ctx.error && !ctx.country) return null;

  const { label: device } = detectDevice();

  return (
    <motion.div initial={{ opacity: 0, y: -4, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="mx-3 mb-2 rounded-2xl px-3.5 py-2.5" style={GLASS.card}>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {ctx.countryCode && (
            <img src={FLAG(ctx.countryCode)} alt={ctx.country}
              className="rounded flex-shrink-0" style={{ width: 20, height: 15, objectFit: "cover" }}
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-white/85 truncate">
              {ctx.city ? `${ctx.city}, ${ctx.country}` : ctx.country}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] text-white/35">
                {device} · ${ctx.balance.toFixed(2)} balance
              </span>
            </div>
          </div>
        </div>
        <RiskPill score={ctx.riskScore} />
      </div>

      {(ctx.isProxy || ctx.isHosting) && (
        <p className="mt-1.5 text-[10px] text-red-400/80 leading-relaxed">
          ⚠️ {ctx.riskReason}
        </p>
      )}
    </motion.div>
  );
}

function PressButton({ onClick, children, className, style, disabled }: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
}) {
  return (
    <motion.button
      whileTap={disabled ? {} : { scale: 0.93 }}
      whileHover={disabled ? {} : { scale: 1.03 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      onClick={onClick}
      className={className}
      style={style}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
}

// ── Simple markdown renderer ──────────────────────────────────────────────────
function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];

  lines.forEach((line, li) => {
    // Inline: **bold** and *italic*
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*(.+?)\*\*|\*(.+?)\*)/g;
    let last = 0;
    let match;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > last) parts.push(line.slice(last, match.index));
      if (match[2]) parts.push(<strong key={match.index} className="text-white font-bold">{match[2]}</strong>);
      else if (match[3]) parts.push(<em key={match.index} className="text-white/80">{match[3]}</em>);
      last = match.index + match[0].length;
    }
    if (last < line.length) parts.push(line.slice(last));

    nodes.push(<span key={li}>{parts}</span>);
    if (li < lines.length - 1) nodes.push(<br key={`br-${li}`} />);
  });

  return nodes;
}

// ── Fallback options shown when AI doesn't include any ────────────────────────
const FALLBACK_OPTIONS: { label: string; msg: string }[] = [
  { label: "⚡ Best offers", msg: "What are the best offers available for my country and device right now?" },
  { label: "💰 Withdraw", msg: "How do I withdraw my balance?" },
  { label: "📡 Check IP", msg: "Check my IP status" },
  { label: "🎯 Earn more", msg: "How can I maximize my earnings on WinWi?" },
];

// ── Parse AI options from response ────────────────────────────────────────────
function parseOptions(content: string): { text: string; options: { label: string; msg: string }[] } {
  const match = content.match(/\nOPTIONS:\s*((?:\[.+?\|.+?\]\s*)+)/s);
  if (!match) return { text: content, options: FALLBACK_OPTIONS };

  const text = content.slice(0, match.index).trim();
  const options: { label: string; msg: string }[] = [];
  const re = /\[(.+?)\|(.+?)\]/g;
  let m;
  while ((m = re.exec(match[1])) !== null) {
    options.push({ label: m[1].trim(), msg: m[2].trim() });
  }
  return { text, options: options.length > 0 ? options : FALLBACK_OPTIONS };
}

function AiOptions({ options, onSend, disabled }: {
  options: { label: string; msg: string }[];
  onSend: (msg: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2 pl-9 pt-1">
      {options.map((opt, i) => (
        <motion.button
          key={opt.label}
          initial={{ opacity: 0, y: 8, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 460, damping: 26 }}
          whileTap={{ scale: 0.91 }}
          whileHover={{ scale: 1.04 }}
          onClick={() => onSend(opt.msg)}
          disabled={disabled}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11.5px] font-semibold text-white/75 disabled:pointer-events-none"
          style={{
            background: "rgba(16,185,129,0.07)",
            border: "1px solid rgba(16,185,129,0.18)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = "rgba(16,185,129,0.16)";
            (e.currentTarget as HTMLElement).style.borderColor = "rgba(16,185,129,0.4)";
            (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.95)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = "rgba(16,185,129,0.07)";
            (e.currentTarget as HTMLElement).style.borderColor = "rgba(16,185,129,0.18)";
            (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.75)";
          }}
        >
          {opt.label}
        </motion.button>
      ))}
    </div>
  );
}

function MessageBubble({ msg, isLast, onSend, loading, onFeedback }: {
  msg: Message;
  isLast?: boolean;
  onSend?: (msg: string) => void;
  loading?: boolean;
  onFeedback?: (fb: "up" | "down") => void;
}) {
  const isUser = msg.role === "user";

  // IP check card message
  if (msg.ipCheck) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        className="w-full">
        <IpCheckCard data={msg.ipCheck} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}
    >
      {(() => {
        const { text, options } = (!isUser && msg.content) ? parseOptions(msg.content) : { text: msg.content, options: [] };
        return (
          <>
            <div className={`flex gap-2 w-full ${isUser ? "justify-end" : "justify-start"}`}>
              {!isUser && (
                <div className="w-7 h-7 rounded-2xl flex-shrink-0 flex items-center justify-center mt-0.5"
                  style={{ background: "linear-gradient(135deg, #10b981, #0d9488)", boxShadow: "0 0 16px rgba(16,185,129,0.35)" }}>
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  isUser ? "text-white rounded-[18px] rounded-tr-[6px]" : "text-white/90 rounded-[18px] rounded-tl-[6px]"
                }`}
                style={isUser ? GLASS.userBubble : GLASS.aiBubble}
              >
                {isUser ? msg.content : renderMarkdown(text || msg.content)}
                {msg.streaming && (
                  <motion.span
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.7, repeat: Infinity }}
                    className="inline-block w-1 h-3.5 rounded-full bg-emerald-400 ml-1 align-middle"
                  />
                )}
              </div>
            </div>

            {/* Dynamic AI options — always shown after streaming finishes */}
            {!isUser && !msg.streaming && onSend && (
              <AiOptions options={options} onSend={onSend} disabled={!!loading} />
            )}

            {/* Feedback + model badge */}
            {!isUser && !msg.streaming && msg.content && onFeedback && (
              <div className="flex items-center gap-2 pl-9 mt-0.5">
                {msg.model && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                    style={{ background: msg.model === "gemini" ? "rgba(99,102,241,0.18)" : "rgba(16,185,129,0.15)", color: msg.model === "gemini" ? "#a5b4fc" : "#6ee7b7", border: msg.model === "gemini" ? "1px solid rgba(99,102,241,0.25)" : "1px solid rgba(16,185,129,0.22)" }}>
                    {msg.model === "gemini" ? "Gemini" : "Llama 4"}
                  </span>
                )}
                <button
                  onClick={() => !msg.feedback && onFeedback("up")}
                  className={`text-[13px] px-2 py-0.5 rounded-full transition-all duration-150 ${msg.feedback === "up" ? "bg-emerald-500/20 text-emerald-400" : "text-white/30 hover:text-emerald-400 hover:bg-emerald-500/10"}`}
                  title="Helpful"
                >👍</button>
                <button
                  onClick={() => !msg.feedback && onFeedback("down")}
                  className={`text-[13px] px-2 py-0.5 rounded-full transition-all duration-150 ${msg.feedback === "down" ? "bg-red-500/20 text-red-400" : "text-white/30 hover:text-red-400 hover:bg-red-500/10"}`}
                  title="Not helpful"
                >👎</button>
              </div>
            )}
          </>
        );
      })()}
    </motion.div>
  );
}

export function WinWiAI({ hideButton = false }: { hideButton?: boolean }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ctx, setCtx] = useState<UserContext | null>(null);
  const [ipAuto, setIpAuto] = useState<IpCheckData | null>(null);
  const [mounted, setMounted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const ctxFetched = useRef(false);
  const { playOpen, playClose, playClick } = useAISound();

  const handleOpen = useCallback(() => { playOpen(); setOpen(true); }, [playOpen]);
  const handleClose = useCallback(() => { playClose(); setOpen(false); }, [playClose]);

  useEffect(() => {
    if (!open) return;
    setMounted(false);
    setTimeout(() => { setMounted(true); inputRef.current?.focus(); }, 150);

    if (!ctxFetched.current) {
      ctxFetched.current = true;
      fetch(`${API_BASE}/ai/context`, { credentials: "include" })
        .then(r => r.json())
        .then((d: UserContext) => setCtx(d))
        .catch(() => setCtx({ ip: "", country: "Unknown", countryCode: "", city: "", isp: "", isProxy: false, isHosting: false, isMobile: false, riskScore: "low", riskReason: "", balance: 0, totalEarned: 0, recentConversionsCount: 0, pendingWithdrawalsCount: 0, error: "failed" }));

      fetch(`${API_BASE}/ai/ip-check`, { credentials: "include" })
        .then(r => r.json())
        .then((d: IpCheckData) => setIpAuto(d))
        .catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const streamAiMessage = useCallback(async (newMessages: Message[]) => {
    const assistantIdx = newMessages.length;
    setMessages(prev => [...prev, { role: "assistant", content: "", streaming: true }]);

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const { label: device, isMobile } = detectDevice();

    try {
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: abortRef.current.signal,
        body: JSON.stringify({
          messages: newMessages.filter(m => !m.ipCheck),
          device,
          isMobile: ctx?.isMobile ?? isMobile,
          country: ctx?.country,
          countryCode: ctx?.countryCode,
          city: ctx?.city,
          isp: ctx?.isp,
          isProxy: ctx?.isProxy,
          isHosting: ctx?.isHosting,
          riskScore: ctx?.riskScore,
          riskReason: ctx?.riskReason,
        }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const evt = JSON.parse(line.slice(6));
              if (evt.model && !evt.done) {
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantIdx] = { ...updated[assistantIdx], model: evt.model };
                  return updated;
                });
              }
              if (evt.content) {
                fullContent += evt.content;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantIdx] = { role: "assistant", content: fullContent, streaming: true, model: updated[assistantIdx]?.model };
                  return updated;
                });
              }
              if (evt.done || evt.error) {
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantIdx] = {
                    role: "assistant",
                    content: fullContent || (evt.error ?? "Something went wrong. Please try again."),
                    streaming: false,
                    model: evt.model ?? updated[assistantIdx]?.model,
                  };
                  return updated;
                });
              }
            } catch { }
          }
        }
        setMessages(prev => {
          const updated = [...prev];
          if (updated[assistantIdx]?.streaming) {
            updated[assistantIdx] = { ...updated[assistantIdx], streaming: false };
          }
          return updated;
        });
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== "AbortError") {
        setMessages(prev => {
          const updated = [...prev];
          updated[assistantIdx] = { role: "assistant", content: "Something went wrong. Please try again.", streaming: false };
          return updated;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [ctx]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    setInput("");
    setLoading(true);

    // ── Special: IP check flow ──────────────────────────────────────────────
    if (text === "__IP_CHECK__") {
      const userMsg: Message = { role: "user", content: "Check my IP status" };
      const afterUser = [...messages, userMsg];
      setMessages(afterUser);

      let ipData: IpCheckData;
      try {
        const r = await fetch(`${API_BASE}/ai/ip-check`, { credentials: "include" });
        ipData = await r.json() as IpCheckData;
      } catch {
        ipData = { ip: "", maskedIp: "", score: 0, risk: "low", vpnStatus: "Clean", isVpn: false, isProxy: false, isTor: false, isDatacenter: false, country: "Unknown", countryCode: "", city: "", error: "lookup failed" };
      }

      const cardMsg: Message = { role: "assistant", content: "", ipCheck: ipData };
      const afterCard = [...afterUser, cardMsg];
      setMessages(afterCard);

      const aiUserMsg: Message = {
        role: "user",
        content: `My IP check result: score ${ipData.score}/100, risk ${ipData.risk}, VPN: ${ipData.vpnStatus}, country: ${ipData.country}. Explain what this means for completing offers on my platform and give me specific advice.`,
      };
      const withAiMsg = [...afterCard, aiUserMsg];
      await streamAiMessage(withAiMsg);
      return;
    }

    // ── Normal chat flow ────────────────────────────────────────────────────
    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    await streamAiMessage(newMessages);
  }, [messages, loading, ctx, streamAiMessage]);

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleFeedback = useCallback((msgIndex: number, fb: "up" | "down") => {
    setMessages(prev => {
      const updated = [...prev];
      if (updated[msgIndex]) updated[msgIndex] = { ...updated[msgIndex], feedback: fb };
      return updated;
    });

    const aiMsg = messages[msgIndex];
    const prevUserMsg = [...messages].slice(0, msgIndex).reverse().find(m => m.role === "user");
    if (!aiMsg?.content || !prevUserMsg) return;

    fetch(`${API_BASE}/ai/feedback`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: prevUserMsg.content,
        answer: aiMsg.content,
        model: aiMsg.model ?? "gemini",
        feedback: fb,
        country: ctx?.country ?? "",
        device: ctx?.isMobile ? "mobile" : "desktop",
      }),
    }).catch(() => {});
  }, [messages, ctx]);

  return (
    <>
      {/* Floating trigger button — hidden during onboarding so it doesn't appear over the tour */}
      <div className="fixed bottom-24 right-4 lg:bottom-8 lg:right-6 z-50">
        <AnimatePresence>
          {!open && !hideButton && (
            <motion.div key="fab"
              initial={{ scale: 0, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 450, damping: 26 }}>
              <motion.div className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)" }}
                animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
              <motion.div className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(16,185,129,0.25) 0%, transparent 70%)" }}
                animate={{ scale: [1, 2, 1], opacity: [0.4, 0, 0.4] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.7 }} />
              <PressButton onClick={handleOpen}
                className="relative w-14 h-14 rounded-full flex items-center justify-center"
                style={{
                  background: "linear-gradient(145deg, #10b981 0%, #059669 50%, #0d9488 100%)",
                  boxShadow: "0 8px 32px rgba(16,185,129,0.55), 0 0 0 1.5px rgba(255,255,255,0.15), inset 0 1px 0 rgba(255,255,255,0.25)",
                }}>
                <WinWiLogo size={30} />
                <div className="absolute -top-1.5 -right-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-black tracking-wider"
                  style={{ background: "linear-gradient(135deg, #0f172a, #1e293b)", border: "1px solid rgba(255,255,255,0.15)", color: "#34d399" }}>
                  AI
                </div>
              </PressButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 lg:hidden"
              style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
              onClick={handleClose} />

            <motion.div key="panel"
              initial={{ opacity: 0, y: 80, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.93 }}
              transition={{ type: "spring", stiffness: 480, damping: 30, mass: 0.8 }}
              className="fixed z-50 bottom-0 left-0 right-0 lg:bottom-8 lg:left-auto lg:right-6 lg:w-[390px] flex flex-col"
              style={{ maxHeight: "88dvh", height: 620 }}>

              {/* Glow burst on open — fades out after 700ms */}
              <motion.div
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                style={{
                  position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", borderRadius: 28,
                  background: "radial-gradient(ellipse at 50% 0%, rgba(16,185,129,0.35) 0%, transparent 70%)",
                }}
              />

              <div className="flex flex-col h-full overflow-hidden rounded-t-[28px] lg:rounded-[28px] relative" style={GLASS.panel}>

                {/* Header */}
                <div className="flex-shrink-0 px-5 pt-4 pb-3"
                  style={{ background: "linear-gradient(180deg, rgba(16,185,129,0.1) 0%, transparent 100%)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <motion.div
                        initial={{ scale: 0, rotate: -90 }}
                        animate={mounted ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -90 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.05 }}
                        className="relative">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.25), rgba(13,148,136,0.15))", border: "1px solid rgba(16,185,129,0.3)", boxShadow: "0 0 20px rgba(16,185,129,0.2)" }}>
                          <WinWiLogo size={24} />
                        </div>
                        <motion.div className="absolute w-2 h-2 rounded-full -top-0.5 -right-0.5"
                          style={{ background: "#34d399", boxShadow: "0 0 8px #34d399" }}
                          animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                          transition={{ duration: 2, repeat: Infinity }} />
                      </motion.div>

                      <motion.div initial={{ opacity: 0, x: -6 }}
                        animate={mounted ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
                        transition={{ delay: 0.1 }}>
                        <div className="flex items-center gap-2">
                          <h2 className="text-[14px] font-bold text-white">WinWi AI</h2>
                          <div className="flex items-center gap-1 rounded-full px-1.5 py-0.5"
                            style={{ background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.25)" }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                              style={{ boxShadow: "0 0 4px #34d399", animation: "pulse 2s infinite" }} />
                            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest">Live</span>
                          </div>
                        </div>
                        <p className="text-[10px] text-white/35 mt-0.5">Platform assistant · Powered by Gemini</p>
                      </motion.div>
                    </div>

                    <div className="flex items-center gap-2">
                      <AnimatePresence>
                        {messages.length > 0 && (
                          <motion.button
                            key="back-btn"
                            initial={{ opacity: 0, scale: 0.75, x: 10 }}
                            animate={{ opacity: 1, scale: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.75, x: 10 }}
                            transition={{ type: "spring", stiffness: 500, damping: 28 }}
                            onClick={() => {
                              playClick();
                              if (abortRef.current) abortRef.current.abort();
                              setMessages([]);
                              setLoading(false);
                              setInput("");
                            }}
                            whileTap={{ scale: 0.88 }}
                            whileHover={{ scale: 1.08, background: "rgba(16,185,129,0.15)", borderColor: "rgba(16,185,129,0.35)" }}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold"
                            style={{
                              background: "rgba(255,255,255,0.06)",
                              border: "1px solid rgba(255,255,255,0.1)",
                              color: "rgba(255,255,255,0.6)",
                            }}>
                            <ChevronLeft className="w-3.5 h-3.5" />
                            Back
                          </motion.button>
                        )}
                      </AnimatePresence>

                      <PressButton onClick={handleClose}
                        className="w-7 h-7 rounded-full flex items-center justify-center"
                        style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.09)" }}>
                        <X className="w-3.5 h-3.5 text-white/50" />
                      </PressButton>
                    </div>
                  </div>
                </div>

                {/* Context card */}
                <div className="flex-shrink-0 pt-2.5">
                  <ContextCard ctx={ctx} />
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3 min-h-0" style={{ scrollbarWidth: "none" }}>
                  {messages.length === 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="space-y-3">

                      {/* IP Check Card — always shown */}
                      <AnimatePresence mode="wait">
                        {ipAuto ? (
                          <IpCheckCard key="ip-card" data={ipAuto} />
                        ) : (
                          <motion.div
                            key="ip-loading"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-2xl"
                            style={{ background: "rgba(8,12,24,0.7)", border: "1px solid rgba(255,255,255,0.07)", maxWidth: 240 }}>
                            <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin flex-shrink-0" />
                            <span className="text-[11px] text-white/35">Checking your IP…</span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Quick actions grid */}
                      <motion.div className="space-y-1"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18 }}>
                        <p className="text-[10px] text-white/25 uppercase tracking-widest font-semibold mb-2">Quick actions</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {QUICK_ACTIONS.map((a, i) => (
                            <motion.button
                              key={a.label}
                              initial={{ opacity: 0, y: 18, scale: 0.94 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ delay: 0.22 + i * 0.055, type: "spring", stiffness: 520, damping: 26 }}
                              whileHover={{ scale: 1.03, borderColor: "rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.09)" }}
                              whileTap={{ scale: 0.90, boxShadow: "0 0 20px rgba(16,185,129,0.35)", background: "rgba(16,185,129,0.18)" }}
                              onClick={() => { playClick(); sendMessage(a.msg); }}
                              disabled={loading}
                              className="flex items-center gap-2 text-left px-3 py-2.5 rounded-xl disabled:pointer-events-none"
                              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", transition: "color 0.15s" }}
                            >
                              <motion.span
                                className="text-[15px] flex-shrink-0"
                                whileTap={{ rotate: [0, -15, 12, 0], scale: [1, 1.3, 1] }}
                                transition={{ duration: 0.3 }}>
                                {a.icon}
                              </motion.span>
                              <span className="text-[11px] text-white/65 leading-tight">{a.label}</span>
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    </motion.div>
                  )}

                  {messages.map((msg, i) => (
                    <MessageBubble
                      key={i}
                      msg={msg}
                      isLast={i === messages.length - 1}
                      onSend={sendMessage}
                      loading={loading}
                      onFeedback={msg.role === "assistant" ? (fb) => handleFeedback(i, fb) : undefined}
                    />
                  ))}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="flex-shrink-0 px-3.5 pt-3 pb-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <motion.div
                    className="flex items-end gap-2.5 rounded-2xl px-4 py-2.5 transition-all"
                    style={GLASS.input}
                    whileFocusWithin={{ border: "1px solid rgba(16,185,129,0.4)", boxShadow: "0 0 20px rgba(16,185,129,0.08)" } as object}>
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Ask about offers, earnings, troubleshooting…"
                      rows={1}
                      disabled={loading}
                      className="flex-1 bg-transparent text-[12.5px] text-white/90 placeholder:text-white/25 resize-none outline-none leading-relaxed max-h-24"
                      style={{ minHeight: 22 }}
                    />
                    <PressButton
                      onClick={() => { playClick(); sendMessage(input); }}
                      disabled={!input.trim() || loading}
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-30"
                      style={{
                        background: input.trim() && !loading
                          ? "linear-gradient(135deg, #10b981, #0d9488)"
                          : "rgba(255,255,255,0.07)",
                      }}>
                      {loading
                        ? <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                        : <Send className="w-3.5 h-3.5 text-white" />}
                    </PressButton>
                  </motion.div>

                  {/* Return button — slides up when user types, hidden otherwise */}
                  <AnimatePresence>
                    {input.trim() && (
                      <motion.div
                        key="return-btn"
                        initial={{ opacity: 0, y: 8, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: 6, height: 0 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className="flex justify-center mt-2 overflow-hidden">
                        <motion.button
                          onClick={() => { playClick(); sendMessage(input); }}
                          whileTap={{ scale: 0.91, y: 2 }}
                          whileHover={{ scale: 1.05, boxShadow: "0 0 24px rgba(16,185,129,0.25)" }}
                          className="flex items-center gap-2 px-7 py-2 rounded-2xl text-[12px] font-bold tracking-wide"
                          style={{
                            background: "linear-gradient(135deg, rgba(16,185,129,0.25), rgba(13,148,136,0.18))",
                            border: "1px solid rgba(16,185,129,0.45)",
                            color: "#34d399",
                            boxShadow: "0 0 16px rgba(16,185,129,0.15)",
                          }}>
                          <CornerDownLeft className="w-3.5 h-3.5" />
                          Return ↵
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
