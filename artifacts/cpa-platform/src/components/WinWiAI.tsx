import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useSpring, useTransform } from "framer-motion";
import { X, Send, ShieldAlert, ShieldCheck, Shield, Globe, Wifi, Loader2, Sparkles, ChevronRight, Zap } from "lucide-react";
import { WinWiLogo } from "./WinWiLogo";

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");

interface Message {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

interface IpInfo {
  ip: string;
  country: string;
  countryCode: string;
  city: string;
  isp: string;
  isProxy: boolean;
  isHosting: boolean;
  isMobile: boolean;
  riskScore: "low" | "medium" | "high";
  riskReason: string;
  error?: string;
}

const SUGGESTIONS = [
  { icon: "🌍", text: "Best offerwall for my country?" },
  { icon: "⚡", text: "Fastest way to earn money?" },
  { icon: "🎯", text: "How to complete offers correctly?" },
  { icon: "❓", text: "Why isn't my offer crediting?" },
];

const FLAG = (code: string) =>
  `https://flagcdn.com/32x24/${code.toLowerCase()}.png`;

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

function RiskPill({ score, reason }: { score: "low" | "medium" | "high"; reason: string }) {
  const cfg = {
    low: { color: "#34d399", bg: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.25)", icon: ShieldCheck, label: "Clean IP" },
    medium: { color: "#fbbf24", bg: "rgba(251,191,36,0.1)", border: "rgba(251,191,36,0.2)", icon: Shield, label: "Moderate" },
    high: { color: "#f87171", bg: "rgba(248,113,113,0.1)", border: "rgba(248,113,113,0.2)", icon: ShieldAlert, label: "VPN Risk" },
  }[score];

  const Icon = cfg.icon;

  return (
    <div style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
      className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
      <Icon className="w-3 h-3" />
      {cfg.label}
    </div>
  );
}

function IpCard({ info }: { info: IpInfo | null }) {
  if (!info) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
        className="mx-3 mb-2 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5"
        style={GLASS.card}
      >
        <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin flex-shrink-0" />
        <span className="text-[11px] text-white/50">Checking your connection…</span>
      </motion.div>
    );
  }
  if (info.error) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="mx-3 mb-2 rounded-2xl px-3.5 py-2.5"
      style={GLASS.card}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {info.countryCode && (
            <img
              src={FLAG(info.countryCode)}
              alt={info.country}
              className="rounded-md flex-shrink-0 object-cover"
              style={{ width: 22, height: 16 }}
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          )}
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-white/90 truncate">
              {info.city ? `${info.city}, ${info.country}` : info.country}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <Wifi className="w-2.5 h-2.5 text-white/30" />
              <span className="text-[10px] text-white/40 truncate">{info.isp || info.ip}</span>
            </div>
          </div>
        </div>
        <RiskPill score={info.riskScore} reason={info.riskReason} />
      </div>
      {(info.isProxy || info.isHosting) && (
        <p className="mt-2 text-[10px] text-red-400/80 leading-relaxed flex items-start gap-1">
          <span>⚠️</span>
          <span>{info.riskReason}</span>
        </p>
      )}
    </motion.div>
  );
}

function PressButton({ onClick, children, className, style }: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      whileHover={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      onClick={onClick}
      className={className}
      style={style}
    >
      {children}
    </motion.button>
  );
}

function MessageBubble({ msg, idx }: { msg: Message; idx: number }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 28, delay: 0 }}
      className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <div className="w-7 h-7 rounded-2xl flex-shrink-0 flex items-center justify-center mt-0.5"
          style={{
            background: "linear-gradient(135deg, #10b981, #0d9488)",
            boxShadow: "0 0 16px rgba(16,185,129,0.35)",
          }}>
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      <div
        className={`max-w-[78%] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "text-white rounded-[18px] rounded-tr-[6px]"
            : "text-white/90 rounded-[18px] rounded-tl-[6px]"
        }`}
        style={isUser ? GLASS.userBubble : GLASS.aiBubble}
      >
        {msg.content || (msg.streaming ? "" : "")}
        {msg.streaming && (
          <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="inline-block w-1 h-3.5 rounded-full bg-emerald-400 ml-1 align-middle"
          />
        )}
      </div>
    </motion.div>
  );
}

export function WinWiAI() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ipInfo, setIpInfo] = useState<IpInfo | null>(null);
  const [mounted, setMounted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      if (!ipInfo) {
        fetch(`${API_BASE}/ai/ip-check`, { credentials: "include" })
          .then(r => r.json())
          .then((d: IpInfo) => setIpInfo(d))
          .catch(() => setIpInfo({ ip: "", country: "Unknown", countryCode: "", city: "", isp: "", isProxy: false, isHosting: false, isMobile: false, riskScore: "low", riskReason: "", error: "failed" }));
      }
      setMounted(false);
      setTimeout(() => { setMounted(true); inputRef.current?.focus(); }, 150);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const assistantIdx = newMessages.length;
    setMessages(prev => [...prev, { role: "assistant", content: "", streaming: true }]);

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: abortRef.current.signal,
        body: JSON.stringify({
          messages: newMessages,
          userCountry: ipInfo?.country,
          userRisk: ipInfo?.riskScore,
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
              if (evt.content) {
                fullContent += evt.content;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantIdx] = { role: "assistant", content: fullContent, streaming: true };
                  return updated;
                });
              }
              if (evt.done || evt.error) {
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantIdx] = {
                    role: "assistant",
                    content: fullContent || (evt.error ?? "Sorry, something went wrong. Please try again."),
                    streaming: false,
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
  }, [messages, loading, ipInfo]);

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {/* Floating trigger button */}
      <div className="fixed bottom-24 right-4 lg:bottom-8 lg:right-6 z-50">
        <AnimatePresence>
          {!open && (
            <motion.div
              key="fab"
              initial={{ scale: 0, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 450, damping: 26 }}
            >
              {/* Outer glow pulse */}
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)" }}
                animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(16,185,129,0.25) 0%, transparent 70%)" }}
                animate={{ scale: [1, 2, 1], opacity: [0.4, 0, 0.4] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              />

              <PressButton
                onClick={() => setOpen(true)}
                className="relative w-14 h-14 rounded-full flex items-center justify-center"
                style={{
                  background: "linear-gradient(145deg, #10b981 0%, #059669 50%, #0d9488 100%)",
                  boxShadow: "0 8px 32px rgba(16,185,129,0.55), 0 0 0 1.5px rgba(255,255,255,0.15), inset 0 1px 0 rgba(255,255,255,0.25)",
                }}
              >
                <WinWiLogo size={30} />
                {/* AI badge */}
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
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 lg:hidden"
              style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
              onClick={() => setOpen(false)}
            />

            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 60, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 60, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="fixed z-50 bottom-0 left-0 right-0 lg:bottom-8 lg:left-auto lg:right-6 lg:w-[390px] flex flex-col"
              style={{ maxHeight: "88dvh", height: 610 }}
            >
              <div className="flex flex-col h-full overflow-hidden rounded-t-[28px] lg:rounded-[28px]"
                style={GLASS.panel}>

                {/* ── Header ── */}
                <div className="flex-shrink-0 px-5 pt-5 pb-4"
                  style={{
                    background: "linear-gradient(180deg, rgba(16,185,129,0.1) 0%, rgba(0,0,0,0) 100%)",
                    borderBottom: "1px solid rgba(255,255,255,0.06)",
                  }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {/* Animated WinWi logo */}
                      <motion.div
                        initial={{ scale: 0, rotate: -90 }}
                        animate={mounted ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -90 }}
                        transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.05 }}
                        className="relative"
                      >
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center"
                          style={{
                            background: "linear-gradient(135deg, rgba(16,185,129,0.25), rgba(13,148,136,0.15))",
                            border: "1px solid rgba(16,185,129,0.3)",
                            boxShadow: "0 0 24px rgba(16,185,129,0.25), inset 0 1px 0 rgba(255,255,255,0.1)",
                          }}>
                          <WinWiLogo size={26} />
                        </div>
                        {/* Orbiting glow dot */}
                        <motion.div
                          className="absolute w-2 h-2 rounded-full -top-0.5 -right-0.5"
                          style={{ background: "#34d399", boxShadow: "0 0 8px #34d399" }}
                          animate={{ scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, x: -8 }}
                        animate={mounted ? { opacity: 1, x: 0 } : { opacity: 0, x: -8 }}
                        transition={{ delay: 0.12 }}
                      >
                        <div className="flex items-center gap-2">
                          <h2 className="text-[15px] font-bold text-white">WinWi AI</h2>
                          <div className="flex items-center gap-1 rounded-full px-2 py-0.5"
                            style={{ background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.25)" }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                              style={{ boxShadow: "0 0 4px #34d399", animation: "pulse 2s infinite" }} />
                            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest">Live</span>
                          </div>
                        </div>
                        <p className="text-[11px] text-white/40 mt-0.5">Powered by Gemini AI</p>
                      </motion.div>
                    </div>

                    <PressButton
                      onClick={() => setOpen(false)}
                      className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                      style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.09)" }}
                    >
                      <X className="w-4 h-4 text-white/60" />
                    </PressButton>
                  </div>
                </div>

                {/* ── IP Card ── */}
                <div className="flex-shrink-0 pt-3">
                  <IpCard info={ipInfo} />
                </div>

                {/* ── Messages ── */}
                <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3 min-h-0"
                  style={{ scrollbarWidth: "none" }}>
                  {messages.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="pt-1 space-y-3"
                    >
                      {/* Welcome bubble */}
                      <div className="flex gap-2">
                        <div className="w-7 h-7 rounded-2xl flex-shrink-0 flex items-center justify-center mt-0.5"
                          style={{ background: "linear-gradient(135deg, #10b981, #0d9488)", boxShadow: "0 0 16px rgba(16,185,129,0.35)" }}>
                          <Sparkles className="w-3.5 h-3.5 text-white" />
                        </div>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ delay: 0.25, type: "spring", stiffness: 400, damping: 28 }}
                          className="rounded-[18px] rounded-tl-[6px] px-4 py-3 text-[13px] text-white/90 leading-relaxed max-w-[82%]"
                          style={GLASS.aiBubble}
                        >
                          Hey! I'm <strong className="text-white">WinWi AI</strong>, your personal rewards guide. I'll help you pick the best offers, troubleshoot issues, and maximize what you earn. What do you need?
                        </motion.div>
                      </div>

                      {/* Suggestions */}
                      <div className="space-y-1.5 pl-9">
                        {SUGGESTIONS.map((s, i) => (
                          <motion.div
                            key={s.text}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.35 + i * 0.07, type: "spring", stiffness: 400, damping: 28 }}
                          >
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              whileHover={{ scale: 1.01, x: 2 }}
                              transition={{ type: "spring", stiffness: 500, damping: 30 }}
                              onClick={() => sendMessage(s.text)}
                              className="w-full flex items-center justify-between gap-2 text-left px-3.5 py-2.5 rounded-2xl transition-colors"
                              style={{
                                background: "rgba(255,255,255,0.04)",
                                border: "1px solid rgba(255,255,255,0.07)",
                              }}
                              onMouseEnter={e => {
                                (e.currentTarget as HTMLElement).style.background = "rgba(16,185,129,0.08)";
                                (e.currentTarget as HTMLElement).style.borderColor = "rgba(16,185,129,0.25)";
                              }}
                              onMouseLeave={e => {
                                (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.04)";
                                (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.07)";
                              }}
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-base">{s.icon}</span>
                                <span className="text-[12px] text-white/70">{s.text}</span>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-emerald-400/60 flex-shrink-0" />
                            </motion.button>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {messages.map((msg, i) => (
                    <MessageBubble key={i} msg={msg} idx={i} />
                  ))}
                  <div ref={bottomRef} />
                </div>

                {/* ── Input ── */}
                <div className="flex-shrink-0 p-4"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <motion.div
                    className="flex items-end gap-2.5 rounded-2xl px-4 py-3 transition-all"
                    style={GLASS.input}
                    whileFocusWithin={{
                      border: "1px solid rgba(16,185,129,0.4)",
                      boxShadow: "0 0 20px rgba(16,185,129,0.08)",
                    } as object}
                  >
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Ask anything about earning…"
                      rows={1}
                      disabled={loading}
                      className="flex-1 bg-transparent text-[13px] text-white/90 placeholder:text-white/30 resize-none outline-none leading-relaxed max-h-24"
                      style={{ fieldSizing: "content" } as React.CSSProperties}
                    />
                    <PressButton
                      onClick={() => sendMessage(input)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-opacity"
                      style={{
                        background: (!input.trim() || loading)
                          ? "rgba(255,255,255,0.06)"
                          : "linear-gradient(135deg, #10b981, #0d9488)",
                        boxShadow: (!input.trim() || loading) ? "none" : "0 4px 20px rgba(16,185,129,0.4)",
                        opacity: (!input.trim() || loading) ? 0.5 : 1,
                        cursor: (!input.trim() || loading) ? "not-allowed" : "pointer",
                      }}
                    >
                      {loading
                        ? <Loader2 className="w-4 h-4 text-white/60 animate-spin" />
                        : <Send className="w-3.5 h-3.5 text-white" />
                      }
                    </PressButton>
                  </motion.div>

                  <div className="flex items-center justify-center gap-1.5 mt-2.5">
                    <Zap className="w-2.5 h-2.5 text-emerald-400/50" />
                    <p className="text-[10px] text-white/25 font-medium">Powered by Gemini AI · Replit credits</p>
                  </div>
                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
