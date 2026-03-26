import { useState } from "react";
import { X, AlertCircle, ExternalLink, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import adtogameLogo from "@assets/ECctbaOs_400x400_1774150504073.png";

interface AdTogameWallProps {
  pubId?: string;
  userId?: string;
  embedUrl?: string;
}

function AdTogameLogo({ size = 64, className = "" }: { size?: number; className?: string }) {
  return (
    <img
      src={adtogameLogo}
      alt="AdTogame"
      width={size}
      height={size}
      className={`object-cover w-full h-full ${className}`}
    />
  );
}

function AdTogameModal({ embedUrl, onClose }: { embedUrl: string; onClose: () => void }) {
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
          <div className="w-9 h-9 rounded-xl overflow-hidden">
            <AdTogameLogo size={36} />
          </div>
          <div>
            <p className="font-display font-bold text-sm leading-tight">AdTogame</p>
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
          title="AdTogame Offerwall"
          className="w-full h-full border-0 block"
          allow="payment; clipboard-write; accelerometer; autoplay"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </motion.div>
  );
}

const VITE_ATG_EMBED_URL = import.meta.env.VITE_ADTOGAME_EMBED_URL as string | undefined;

export function AdTogameWall({ pubId, userId }: AdTogameWallProps) {
  const [open, setOpen] = useState(false);

  const embedUrl = VITE_ATG_EMBED_URL
    ? VITE_ATG_EMBED_URL.replace("{uid}", encodeURIComponent(userId ?? "guest"))
    : undefined;

  const isReady = !!embedUrl;

  return (
    <>
      {/* Animated launcher tile */}
      <motion.div
        onClick={() => isReady && setOpen(true)}
        initial={{ opacity: 0, scale: 0.88, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        whileHover={isReady ? { scale: 1.04, y: -4 } : {}}
        whileTap={isReady ? { scale: 0.96 } : {}}
        className={`relative w-44 h-44 rounded-3xl select-none overflow-hidden
          ${isReady ? "cursor-pointer" : "cursor-default opacity-75"}
        `}
        style={{
          background: "linear-gradient(135deg, rgba(124,58,237,0.18) 0%, rgba(139,92,246,0.08) 50%, rgba(16,185,129,0.08) 100%)",
          border: "1.5px solid rgba(139,92,246,0.35)",
          boxShadow: isReady
            ? "0 0 0px rgba(139,92,246,0), 0 4px 24px rgba(0,0,0,0.3)"
            : "0 4px 24px rgba(0,0,0,0.2)",
        }}
        whileInView={isReady ? {
          boxShadow: ["0 0 0px rgba(139,92,246,0.0)", "0 0 24px rgba(139,92,246,0.35)", "0 0 0px rgba(139,92,246,0.0)"],
        } : {}}
      >
        {/* Animated purple glow behind logo */}
        <motion.div
          className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at 50% 40%, rgba(139,92,246,0.22) 0%, transparent 70%)",
          }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: "repeating-linear-gradient(0deg, white 0px, white 1px, transparent 1px, transparent 20px), repeating-linear-gradient(90deg, white 0px, white 1px, transparent 1px, transparent 20px)",
          }}
        />

        {/* Premium badge — top left */}
        <motion.div
          className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 rounded-full"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #a855f7)",
            boxShadow: "0 0 10px rgba(139,92,246,0.6)",
          }}
          animate={{ boxShadow: ["0 0 8px rgba(139,92,246,0.5)", "0 0 16px rgba(139,92,246,0.8)", "0 0 8px rgba(139,92,246,0.5)"] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Star className="w-2.5 h-2.5 text-white fill-white" />
          <span className="text-[9px] font-bold text-white uppercase tracking-wide">Premium</span>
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

        {/* Logo */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
          <motion.div
            className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg"
            style={{ boxShadow: "0 4px 20px rgba(139,92,246,0.4)" }}
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <AdTogameLogo size={64} />
          </motion.div>

          <div className="text-center px-2">
            <p className="font-display font-bold text-sm leading-tight text-white">AdTogame</p>
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(167,139,250,0.85)" }}>
              {isReady ? "Tap to open" : "Setup required"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Setup instructions */}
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
            AdTogame is a CPA affiliate network. To embed their offerwall you need the <strong>iframe URL</strong> from your publisher dashboard.
          </p>
          <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside">
            <li>Log in to your AdTogame dashboard</li>
            <li>Go to <strong>Offerwall</strong> → <strong>Integration</strong></li>
            <li>Copy the iframe embed URL</li>
            <li>Add it as <code className="text-primary bg-primary/10 px-1 rounded">VITE_ADTOGAME_EMBED_URL</code></li>
          </ol>
          <a
            href="https://adtogame.everflowclient.io"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
          >
            Open AdTogame Dashboard <ExternalLink className="w-3 h-3" />
          </a>
        </motion.div>
      )}

      <AnimatePresence>
        {open && embedUrl && (
          <AdTogameModal embedUrl={embedUrl} onClose={() => setOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
