import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Bot, Shield, ShieldAlert, ShieldCheck, Globe, Wifi, Loader2, Sparkles, ChevronRight } from "lucide-react";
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
  "Which offerwall works best for my country?",
  "How do I complete offers without issues?",
  "Why aren't my offers crediting?",
  "What's the fastest way to earn?",
];

const FLAG_URL = (code: string) =>
  `https://flagcdn.com/24x18/${code.toLowerCase()}.png`;

function RiskBadge({ score }: { score: "low" | "medium" | "high" }) {
  if (score === "low") return (
    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
      <ShieldCheck className="w-3.5 h-3.5" /> Clean IP
    </span>
  );
  if (score === "medium") return (
    <span className="flex items-center gap-1 text-xs font-semibold text-amber-400">
      <Shield className="w-3.5 h-3.5" /> Moderate Risk
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-xs font-semibold text-red-400">
      <ShieldAlert className="w-3.5 h-3.5" /> High Risk
    </span>
  );
}

function IpCard({ info }: { info: IpInfo | null; }) {
  if (!info) {
    return (
      <div className="mx-3 mb-3 rounded-xl border border-white/8 bg-white/4 p-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Checking your connection...
      </div>
    );
  }

  if (info.error) return null;

  const ringColor = info.riskScore === "low"
    ? "border-emerald-500/30"
    : info.riskScore === "high"
      ? "border-red-500/30"
      : "border-amber-500/30";

  const bgColor = info.riskScore === "low"
    ? "bg-emerald-500/5"
    : info.riskScore === "high"
      ? "bg-red-500/5"
      : "bg-amber-500/5";

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`mx-3 mb-3 rounded-xl border ${ringColor} ${bgColor} p-3`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {info.countryCode && (
            <img
              src={FLAG_URL(info.countryCode)}
              alt={info.country}
              className="rounded-sm flex-shrink-0"
              style={{ width: 20, height: 15, objectFit: "cover" }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Globe className="w-3 h-3 text-muted-foreground flex-shrink-0" />
              <span className="truncate">{info.city ? `${info.city}, ${info.country}` : info.country}</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <Wifi className="w-2.5 h-2.5 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground truncate">{info.isp || info.ip}</span>
            </div>
          </div>
        </div>
        <RiskBadge score={info.riskScore} />
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">{info.riskReason}</p>
    </motion.div>
  );
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isUser && (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-[0_0_10px_rgba(16,185,129,0.4)]">
          <Sparkles className="w-3 h-3 text-white" />
        </div>
      )}
      <div
        className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-md"
            : "bg-card border border-border text-foreground rounded-tl-md"
        }`}
      >
        {msg.content}
        {msg.streaming && (
          <span className="inline-block w-1.5 h-3.5 bg-emerald-400 rounded-sm ml-1 animate-pulse align-middle" />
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
  const [logoAnimated, setLogoAnimated] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && !ipInfo) {
      fetch(`${API_BASE}/ai/ip-check`, { credentials: "include" })
        .then(r => r.json())
        .then((d: IpInfo) => setIpInfo(d))
        .catch(() => setIpInfo({ ip: "", country: "Unknown", countryCode: "", city: "", isp: "", isProxy: false, isHosting: false, isMobile: false, riskScore: "low", riskReason: "", error: "failed" }));
    }
    if (open) {
      setLogoAnimated(false);
      setTimeout(() => setLogoAnimated(true), 100);
      setTimeout(() => inputRef.current?.focus(), 300);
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
          userIp: ipInfo?.ip,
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
                  updated[assistantIdx] = { role: "assistant", content: fullContent || (evt.error ? "Sorry, I'm having trouble right now. Please try again." : ""), streaming: false };
                  return updated;
                });
              }
            } catch {}
          }
        }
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
      {/* Floating button */}
      <div className="fixed bottom-24 right-4 lg:bottom-8 lg:right-6 z-50">
        <AnimatePresence>
          {!open && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              onClick={() => setOpen(true)}
              className="relative group"
              aria-label="Open WinWi AI"
            >
              {/* Pulse rings */}
              <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" style={{ animationDuration: "2s" }} />
              <span className="absolute inset-1 rounded-full bg-emerald-500/10 animate-ping" style={{ animationDuration: "2.5s", animationDelay: "0.3s" }} />

              {/* Button */}
              <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-[0_0_30px_rgba(16,185,129,0.5)] flex items-center justify-center transition-transform group-hover:scale-110">
                <WinWiLogo size={32} />
              </div>

              {/* AI badge */}
              <div className="absolute -top-1 -right-1 bg-card border border-border rounded-full px-1.5 py-0.5 text-[9px] font-bold text-emerald-400 shadow-sm">
                AI
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop (mobile) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 30 }}
              className="fixed z-50 bottom-0 left-0 right-0 lg:bottom-8 lg:left-auto lg:right-6 lg:w-[400px] flex flex-col"
              style={{ maxHeight: "85dvh", height: 600 }}
            >
              {/* Panel */}
              <div className="flex flex-col h-full rounded-t-3xl lg:rounded-3xl overflow-hidden border border-white/10 shadow-2xl"
                style={{
                  background: "linear-gradient(180deg, #0f172a 0%, #080f1e 100%)",
                  boxShadow: "0 0 60px rgba(16,185,129,0.15), 0 25px 50px rgba(0,0,0,0.6)",
                }}>

                {/* Header */}
                <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-white/8"
                  style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(20,184,166,0.06) 100%)" }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {/* Animated logo */}
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={logoAnimated ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -180 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
                        className="relative"
                      >
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                          <WinWiLogo size={24} />
                        </div>
                        <motion.div
                          className="absolute -inset-1 rounded-xl border border-emerald-400/20"
                          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0, 0.6] }}
                          transition={{ duration: 2.5, repeat: Infinity }}
                        />
                      </motion.div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-bold text-white">WinWi AI</h2>
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.4 }}
                            className="flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 rounded-full px-1.5 py-0.5"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-[9px] font-semibold text-emerald-400 uppercase tracking-wide">Live</span>
                          </motion.div>
                        </div>
                        <p className="text-[10px] text-muted-foreground">Your rewards assistant</p>
                      </div>
                    </div>

                    <button
                      onClick={() => setOpen(false)}
                      className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* IP card */}
                <div className="flex-shrink-0 pt-3">
                  <IpCard info={ipInfo} />
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-3 py-1 space-y-3 min-h-0">
                  {messages.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="pt-2"
                    >
                      {/* Welcome message */}
                      <div className="flex gap-2 mb-4">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-[0_0_10px_rgba(16,185,129,0.4)]">
                          <Sparkles className="w-3 h-3 text-white" />
                        </div>
                        <div className="bg-card border border-border rounded-2xl rounded-tl-md px-3 py-2 text-sm text-foreground leading-relaxed">
                          Hey! I'm <strong>WinWi AI</strong> — here to help you maximize your earnings. I can recommend the best offers for your country, help troubleshoot issues, and guide you through completing any offer. What can I help you with?
                        </div>
                      </div>

                      {/* Suggestion chips */}
                      <div className="space-y-1.5 pl-8">
                        {SUGGESTIONS.map((s, i) => (
                          <motion.button
                            key={s}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3 + i * 0.07 }}
                            onClick={() => sendMessage(s)}
                            className="w-full flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl border border-border hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all text-xs text-muted-foreground hover:text-foreground group"
                          >
                            <span>{s}</span>
                            <ChevronRight className="w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-400" />
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {messages.map((msg, i) => (
                    <MessageBubble key={i} msg={msg} />
                  ))}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="flex-shrink-0 p-3 border-t border-white/8">
                  <div className="flex gap-2 items-end bg-card border border-border rounded-2xl px-3 py-2 focus-within:border-emerald-500/50 focus-within:shadow-[0_0_15px_rgba(16,185,129,0.1)] transition-all">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Ask me anything about earning..."
                      rows={1}
                      className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none max-h-24 leading-relaxed"
                      style={{ fieldSizing: "content" } as React.CSSProperties}
                      disabled={loading}
                    />
                    <button
                      onClick={() => sendMessage(input)}
                      disabled={!input.trim() || loading}
                      className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-all shadow-[0_0_10px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 text-white animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                  </div>
                  <p className="text-[9px] text-muted-foreground text-center mt-2 opacity-50">
                    Powered by WinWi AI · Uses Replit AI
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
