import { useState } from "react";
import { X, AlertCircle, ExternalLink, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const BASE = import.meta.env.BASE_URL;

interface FlexWallWallProps {
  userId?: string;
}

function FlexWallModal({ embedUrl, onClose }: { embedUrl: string; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col bg-background/95 backdrop-blur-xl"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card/80 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center"
            style={{ background: "#111", border: "1.5px solid rgba(255,204,0,0.35)" }}
          >
            <img src={`${BASE}flexwall-logo.png`} alt="FlexWall" className="w-full h-full object-contain p-0.5" />
          </div>
          <div>
            <p className="font-display font-bold text-sm leading-tight">FlexWall</p>
            <p className="text-xs text-muted-foreground">Complete offers to earn rewards</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-xl bg-secondary hover:bg-secondary/80 border border-border flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          src={embedUrl}
          title="FlexWall Offerwall"
          className="w-full h-full border-0 block"
          allow="payment; clipboard-write; accelerometer; autoplay"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </motion.div>
  );
}

const VITE_FLEXWALL_EMBED_URL = import.meta.env.VITE_FLEXWALL_EMBED_URL as string | undefined;

export function FlexWallWall({ userId }: FlexWallWallProps) {
  const [open, setOpen] = useState(false);

  const embedUrl = VITE_FLEXWALL_EMBED_URL
    ? VITE_FLEXWALL_EMBED_URL.replace("{uid}", encodeURIComponent(userId ?? "guest"))
    : undefined;

  const isReady = !!embedUrl;

  return (
    <>
      {/* Launcher tile */}
      <motion.div
        onClick={() => isReady && setOpen(true)}
        initial={{ opacity: 0, scale: 0.88, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28, delay: 0.1 }}
        whileHover={isReady ? { scale: 1.04, y: -4 } : {}}
        whileTap={isReady ? { scale: 0.96 } : {}}
        className={`relative select-none overflow-hidden rounded-3xl
          ${isReady ? "cursor-pointer" : "cursor-default opacity-80"}
        `}
        style={{
          background: "linear-gradient(135deg, rgba(255,204,0,0.14) 0%, rgba(255,180,0,0.07) 50%, rgba(20,20,20,0.10) 100%)",
          border: "1.5px solid rgba(255,204,0,0.32)",
          boxShadow: isReady ? "0 4px 24px rgba(0,0,0,0.30)" : "0 4px 24px rgba(0,0,0,0.20)",
          width: 176,
          height: 176,
        }}
      >
        {/* Yellow glow */}
        <motion.div
          className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,204,0,0.18) 0%, transparent 70%)" }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Grid pattern */}
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, white 0px, white 1px, transparent 1px, transparent 20px), repeating-linear-gradient(90deg, white 0px, white 1px, transparent 1px, transparent 20px)",
          }}
        />

        {/* Hot badge — top left */}
        <motion.div
          className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 rounded-full"
          style={{ background: "linear-gradient(135deg, #b8860b, #ffcc00)", boxShadow: "0 0 10px rgba(255,204,0,0.6)" }}
          animate={{ boxShadow: ["0 0 8px rgba(255,204,0,0.5)", "0 0 16px rgba(255,204,0,0.85)", "0 0 8px rgba(255,204,0,0.5)"] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Zap className="w-2.5 h-2.5 text-black fill-black" />
          <span className="text-[9px] font-bold text-black uppercase tracking-wide">Hot</span>
        </motion.div>

        {/* Live badge — top right */}
        {isReady && (
          <div className="absolute top-3 right-3 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25">
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-emerald-400"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wide">Live</span>
          </div>
        )}

        {/* Logo + label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
          <motion.div
            className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center"
            style={{ background: "#111", boxShadow: "0 4px 20px rgba(255,204,0,0.35)", border: "1px solid rgba(255,204,0,0.25)" }}
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <img src={`${BASE}flexwall-logo.png`} alt="FlexWall" className="w-full h-full object-contain p-1.5" />
          </motion.div>
          <div className="text-center px-2">
            <p className="font-display font-bold text-sm leading-tight text-white">FlexWall</p>
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,204,0,0.80)" }}>
              {isReady ? "Tap to open" : "Setup required"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Setup instructions when not configured */}
      {!isReady && (
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="flex-1 min-w-[260px] rounded-3xl border border-dashed border-border/60 bg-card/50 p-6 flex flex-col gap-4 justify-center"
        >
          <div className="flex items-center gap-2 text-yellow-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p className="text-sm font-semibold">Embed URL needed</p>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            FlexWall is a CPA offerwall network. To embed their offerwall you need the <strong>iframe URL</strong> from your FlexWall publisher dashboard.
          </p>
          <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside">
            <li>Log in to your FlexWall publisher account</li>
            <li>Navigate to <strong>Offerwall</strong> → <strong>Embed / Integration</strong></li>
            <li>Copy the iframe embed URL</li>
            <li>Add it as <code className="text-primary bg-primary/10 px-1 rounded">VITE_FLEXWALL_EMBED_URL</code></li>
          </ol>
          <a
            href="https://flexwall.io"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-yellow-400 hover:underline font-medium"
          >
            Open FlexWall Dashboard <ExternalLink className="w-3 h-3" />
          </a>
        </motion.div>
      )}

      <AnimatePresence>
        {open && embedUrl && (
          <FlexWallModal embedUrl={embedUrl} onClose={() => setOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
