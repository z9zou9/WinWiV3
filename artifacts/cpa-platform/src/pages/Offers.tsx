import { AppLayout } from "@/components/layout/AppLayout";
import { useListOffers } from "@workspace/api-client-react";
import { OfferCard } from "@/components/OfferCard";
import { useState, useRef, useCallback, useEffect } from "react";
import {
  Gamepad2, Smartphone, ClipboardList, MonitorPlay, ShoppingCart,
  Target, LayoutGrid, Layers, X, AlertCircle, ExternalLink,
  Zap, Star, ChevronRight, Gift, TrendingUp,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { motion, AnimatePresence } from "framer-motion";
import { Maximize2, Minimize2 } from "lucide-react";
import { useOfferwallOpen } from "@/contexts/OfferwallContext";
import playtimeLogo from "@assets/logo_white_1774247093763.png";
import zadflyLogo from "@assets/OfferwallFrameLogo1_1774306306631.png";

type OfferwallStatus = { flexwall: boolean; playtime: boolean; adtowall: boolean; zadfly: boolean; offery: boolean; pixylabs: boolean; adswedmedia: boolean; taskwall: boolean };

function useOfferwallStatus() {
  const [status, setStatus] = useState<OfferwallStatus | null>(null);
  useEffect(() => {
    fetch(`${API_BASE}/offerwall/status`, { credentials: "include" })
      .then(r => r.json())
      .then((d: OfferwallStatus) => setStatus(d))
      .catch(() => setStatus({ flexwall: false, playtime: false, adtowall: false, zadfly: false, offery: false, pixylabs: false, adswedmedia: false, taskwall: false }));
  }, []);
  return status;
}

interface CustomNetwork {
  id: number;
  key: string;
  name: string;
  logoData: string | null;
  accentColor: string;
  isActive: boolean;
}

function useCustomNetworks() {
  const [networks, setNetworks] = useState<CustomNetwork[]>([]);
  useEffect(() => {
    fetch(`${API_BASE}/offerwall/networks`, { credentials: "include" })
      .then(r => r.ok ? r.json() : [])
      .then(setNetworks)
      .catch(() => setNetworks([]));
  }, []);
  return networks;
}

function buildCustomPartner(net: CustomNetwork): OfferwallPartner {
  const glowColor = net.accentColor + "55";
  return {
    id: net.key,
    name: net.name,
    tagline: "Earn with " + net.name,
    accentColor: net.accentColor,
    glowColor,
    badgeLabel: "New",
    badgeBg: `linear-gradient(135deg, ${net.accentColor}aa, ${net.accentColor})`,
    badgeText: "#fff",
    offerCount: "100+",
    avgPayout: "$3.00+",
    bgPattern: `linear-gradient(145deg, #0d0d0d 0%, #181818 50%, #0d0d0d 100%)`,
    logoNode: net.logoData ? (
      <div className="w-full h-full flex items-center justify-center" style={{ background: net.accentColor + "22" }}>
        <img src={net.logoData} alt={net.name} className="w-full h-full object-contain p-1.5" />
      </div>
    ) : (
      <div className="w-full h-full flex items-center justify-center" style={{ background: net.accentColor + "22" }}>
        <span className="text-2xl font-black" style={{ color: net.accentColor }}>{net.name[0]}</span>
      </div>
    ),
    embedUrl: undefined,
    apiEndpoint: `${API_BASE}/offerwall/custom/${net.key}/url`,
    setupUrl: "#",
    envKey: net.key,
    statusKey: "adtowall" as keyof OfferwallStatus,
  };
}

const BASE = import.meta.env.BASE_URL;
const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");


const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94], delay },
});

const CATEGORIES = [
  { id: "", label: "All", icon: Target },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "apps", label: "Apps", icon: Smartphone },
  { id: "surveys", label: "Surveys", icon: ClipboardList },
  { id: "videos", label: "Videos", icon: MonitorPlay },
  { id: "shopping", label: "Shopping", icon: ShoppingCart },
];

type Tab = "offerwall" | "featured";

// ── Shared floating modal ────────────────────────────────────────────────────
function OfferwallModal({
  embedUrl, title, logoNode, onClose,
}: { embedUrl: string; title: string; logoNode: React.ReactNode; onClose: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const { setOfferwallOpen } = useOfferwallOpen();

  useEffect(() => {
    setOfferwallOpen(true);
    return () => setOfferwallOpen(false);
  }, [setOfferwallOpen]);

  const cardClass = expanded
    ? "fixed inset-0 z-[100] flex flex-col"
    : "fixed inset-x-3 bottom-3 top-16 z-[100] flex flex-col sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[480px] sm:bottom-6 sm:top-auto sm:h-[88vh]";

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 z-[99]"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Floating card */}
      <motion.div
        className={`${cardClass} overflow-hidden`}
        style={{
          background: "rgba(10,12,18,0.98)",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: expanded ? 0 : 24,
          boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
        }}
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(15,16,22,0.95)" }}
        >
          {/* Left: logo + title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0">{logoNode}</div>
            <p className="font-display font-bold text-sm">{title}</p>
          </div>

          {/* Right: action buttons */}
          <div className="flex items-center gap-1.5">
            {/* Open in new tab */}
            <motion.a
              href={embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
              whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.11)" }}
              whileTap={{ scale: 0.92 }}
              title="Open in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </motion.a>

            {/* Expand / collapse */}
            <motion.button
              onClick={() => setExpanded(e => !e)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
              whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.11)" }}
              whileTap={{ scale: 0.92 }}
              title={expanded ? "Collapse" : "Expand"}
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </motion.button>

            {/* Close */}
            <motion.button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
              whileHover={{ scale: 1.08, background: "rgba(255,255,255,0.11)" }}
              whileTap={{ scale: 0.92 }}
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>

        {/* iframe content */}
        <div className="flex-1 min-h-0 relative bg-white">
          {/* Loading overlay — disappears once iframe fires onLoad */}
          <AnimatePresence>
            {!iframeLoaded && (
              <motion.div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4"
                style={{ background: "rgba(10,12,18,0.98)" }}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div
                  className="w-10 h-10 rounded-full border-2 border-muted border-t-primary"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                />
                <p className="text-sm text-muted-foreground">Loading {title}…</p>
                <motion.a
                  href={embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-border text-muted-foreground hover:text-foreground transition-colors"
                  style={{ background: "rgba(255,255,255,0.05)" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 3 }}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Taking too long? Open in browser
                </motion.a>
              </motion.div>
            )}
          </AnimatePresence>

          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-full block"
            style={{ border: 0, padding: 0, margin: 0 }}
            scrolling="yes"
            frameBorder={0}
            allow="payment; clipboard-write; accelerometer; autoplay; camera; microphone"
            onLoad={() => setIframeLoaded(true)}
          />

          {/* Floating bottom-right button — open in new tab */}
          <motion.a
            href={embedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-4 right-4 w-11 h-11 rounded-full flex items-center justify-center shadow-2xl"
            style={{
              background: "rgba(15,16,22,0.92)",
              border: "1.5px solid rgba(255,255,255,0.15)",
              backdropFilter: "blur(8px)",
            }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, type: "spring", stiffness: 400 }}
            whileHover={{ scale: 1.12, boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
            whileTap={{ scale: 0.92 }}
            title="Open in new tab"
          >
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
          </motion.a>
        </div>
      </motion.div>
    </>
  );
}

// ── Offerwall partner card ──────────────────────────────────────────────────
type OfferwallPartner = {
  id: string;
  name: string;
  tagline: string;
  offerCount: string;
  avgPayout: string;
  accentColor: string;
  glowColor: string;
  badgeLabel: string;
  badgeBg: string;
  badgeText: string;
  logoNode: React.ReactNode;
  bgPattern: string;
  embedUrl: string | undefined;
  apiEndpoint?: string;
  feedEndpoint?: string;
  openInNewTab?: boolean;
  setupUrl: string;
  envKey: string;
  statusKey: keyof OfferwallStatus;
};

// ── Pixylabs native feed modal ───────────────────────────────────────────────
type FeedOffer = {
  id: string;
  name: string;
  description: string;
  payout: number;
  category: string;
  imageUrl: string;
  clickUrl: string;
  country: string;
  conversionType: string;
};

function PixylabsFeedModal({
  feedEndpoint, title, logoNode, accentColor, glowColor, onClose,
}: { feedEndpoint: string; title: string; logoNode: React.ReactNode; accentColor: string; glowColor: string; onClose: () => void }) {
  const [offers, setOffers] = useState<FeedOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setOfferwallOpen } = useOfferwallOpen();

  useEffect(() => {
    setOfferwallOpen(true);
    return () => setOfferwallOpen(false);
  }, [setOfferwallOpen]);

  useEffect(() => {
    fetch(feedEndpoint, { credentials: "include" })
      .then(r => r.json())
      .then((d: { offers?: FeedOffer[]; error?: string }) => {
        if (d.error) throw new Error(d.error);
        setOffers(d.offers ?? []);
      })
      .catch(e => setError(e.message ?? "Failed to load offers"))
      .finally(() => setLoading(false));
  }, [feedEndpoint]);

  const ptsPerDollar = 1000;

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[99]"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)" }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="fixed inset-x-3 bottom-3 top-16 z-[100] flex flex-col sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[520px] sm:bottom-6 sm:top-auto sm:h-[88vh] overflow-hidden"
        style={{
          background: "rgba(10,12,18,0.98)",
          border: "1px solid rgba(255,255,255,0.10)",
          borderRadius: 24,
          boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
        }}
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(15,16,22,0.95)" }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0">{logoNode}</div>
            <div>
              <p className="font-display font-bold text-sm">{title}</p>
              <p className="text-[10px] text-muted-foreground">Complete offers to earn points</p>
            </div>
          </div>
          <motion.button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
            whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
          >
            <X className="w-3.5 h-3.5" />
          </motion.button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <motion.div
                className="w-9 h-9 rounded-full border-2 border-muted border-t-primary"
                animate={{ rotate: 360 }} transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
              />
              <p className="text-sm text-muted-foreground">Loading offers…</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
              <AlertCircle className="w-10 h-10 text-red-400 opacity-60" />
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          )}

          {!loading && !error && offers.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-center">
              <Gift className="w-10 h-10 text-muted-foreground opacity-40" />
              <p className="text-sm text-muted-foreground">No offers available right now. Check back soon.</p>
            </div>
          )}

          {!loading && !error && offers.map((offer, i) => (
            <motion.a
              key={offer.id}
              href={offer.clickUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer group"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                textDecoration: "none",
              }}
              whileHover={{ background: `${accentColor}12`, borderColor: `${accentColor}40` }}
            >
              {/* Icon / image */}
              <div className="w-14 h-14 rounded-xl shrink-0 overflow-hidden flex items-center justify-center" style={{ background: `${accentColor}20` }}>
                {offer.imageUrl && offer.imageUrl !== "undefined" && offer.imageUrl !== "" ? (
                  <img src={offer.imageUrl} alt={offer.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                ) : (
                  <span className="text-xl font-black" style={{ color: accentColor }}>{offer.name[0]}</span>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-white truncate group-hover:text-white">{offer.name}</p>
                {offer.description && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{offer.description}</p>}
                <div className="flex items-center gap-2 mt-1.5">
                  {offer.conversionType && (
                    <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full" style={{ background: `${accentColor}25`, color: accentColor }}>
                      {offer.conversionType}
                    </span>
                  )}
                  {offer.category && (
                    <span className="text-[9px] text-muted-foreground">{offer.category}</span>
                  )}
                </div>
              </div>

              {/* Payout */}
              <div className="shrink-0 text-right">
                <p className="font-black text-sm" style={{ color: accentColor }}>
                  +{offer.payout > 0 ? Math.round(offer.payout * ptsPerDollar).toLocaleString() : "?"}
                </p>
                <p className="text-[9px] text-muted-foreground">pts</p>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground mt-1 ml-auto group-hover:text-white" />
              </div>
            </motion.a>
          ))}
        </div>
      </motion.div>
    </>
  );
}

type Ripple = { id: number; x: number; y: number };

function PartnerTile({ partner, userId, delay, configured }: { partner: OfferwallPartner; userId?: string; delay?: number; configured?: boolean }) {
  const [open, setOpen] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [shine, setShine] = useState({ x: 50, y: 50 });
  const [fetchedUrl, setFetchedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const rippleId = useRef(0);

  const staticUrl = partner.embedUrl
    ? partner.embedUrl.replace("{uid}", encodeURIComponent(userId ?? "guest"))
    : undefined;

  const resolvedUrl = fetchedUrl ?? staticUrl;
  const isReady = !!(staticUrl) || (!!partner.feedEndpoint && configured !== false) || (!!partner.apiEndpoint && configured !== false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({ x: (py - 0.5) * -18, y: (px - 0.5) * 18 });
    setShine({ x: px * 100, y: py * 100 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    setTilt({ x: 0, y: 0 });
    setShine({ x: 50, y: 50 });
  }, []);

  const handleClick = useCallback(async (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const id = ++rippleId.current;
    setRipples(prev => [...prev, { id, x, y }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 700);

    if (!isReady) return;

    // Feed-based offerwall (e.g. Pixylabs/Skylup) — no iframe, show native offer list
    if (partner.feedEndpoint) {
      setFeedOpen(true);
      return;
    }

    if (staticUrl) {
      setOpen(true);
      return;
    }

    if (partner.apiEndpoint) {
      if (fetchedUrl) {
        if (partner.openInNewTab) { window.open(fetchedUrl, "_blank", "noopener,noreferrer"); return; }
        setOpen(true);
        return;
      }
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(partner.apiEndpoint, { credentials: "include" });
        if (!res.ok) {
          const body = await res.json().catch(() => ({})) as { error?: string };
          if (res.status === 503) throw new Error(body.error ?? "This offerwall is not configured yet");
          if (res.status === 401) throw new Error("Please log in to access this offerwall");
          throw new Error(body.error ?? "Failed to load offerwall");
        }
        const data = await res.json() as { url?: string };
        if (!data.url) throw new Error("No URL returned");
        setFetchedUrl(data.url);
        if (partner.openInNewTab) { window.open(data.url, "_blank", "noopener,noreferrer"); return; }
        setOpen(true);
      } catch (err) {
        setFetchError(err instanceof Error ? err.message : "Could not load offerwall");
      } finally {
        setLoading(false);
      }
    }
  }, [isReady, staticUrl, fetchedUrl, partner.feedEndpoint, partner.apiEndpoint]);

  return (
    <>
      <motion.button
        ref={cardRef}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
        initial={{ opacity: 0, scale: 0.88, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 24, delay: delay ?? 0 }}
        whileTap={{ scale: 0.96 }}
        className="relative w-full aspect-square rounded-3xl overflow-hidden flex flex-col items-center justify-between p-5 text-left select-none"
        style={{
          background: partner.bgPattern,
          border: `1.5px solid ${hovered ? partner.accentColor + "80" : partner.accentColor + "38"}`,
          boxShadow: hovered
            ? `0 0 0 1px ${partner.accentColor}30, 0 20px 80px ${partner.glowColor}, 0 4px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.10)`
            : `0 8px 40px ${partner.glowColor}, 0 2px 12px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06)`,
          cursor: isReady ? "pointer" : "default",
          transform: `perspective(700px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: hovered
            ? "border-color 0.15s, box-shadow 0.15s, transform 0.08s"
            : "border-color 0.4s, box-shadow 0.4s, transform 0.55s cubic-bezier(0.25,0.46,0.45,0.94)",
          willChange: "transform",
        }}
      >
        {/* Static ambient top glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse 75% 50% at 50% -10%, ${partner.accentColor}32 0%, transparent 70%)`,
          }}
        />

        {/* Mouse-tracking specular shine */}
        <div
          className="absolute inset-0 pointer-events-none rounded-3xl transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle 120px at ${shine.x}% ${shine.y}%, rgba(255,255,255,${hovered ? "0.10" : "0"}) 0%, transparent 70%)`,
            opacity: hovered ? 1 : 0,
          }}
        />

        {/* Hover sweep shimmer */}
        <div
          className="absolute inset-0 pointer-events-none rounded-3xl overflow-hidden"
          style={{ opacity: hovered ? 1 : 0, transition: "opacity 0.3s" }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.06) 50%, transparent 70%)`,
              transform: hovered ? "translateX(100%)" : "translateX(-100%)",
              transition: hovered ? "transform 0.65s ease" : "none",
            }}
          />
        </div>

        {/* Click ripples */}
        {ripples.map(r => (
          <span
            key={r.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${r.x}%`,
              top: `${r.y}%`,
              width: 8,
              height: 8,
              marginLeft: -4,
              marginTop: -4,
              background: partner.accentColor + "70",
              animation: "rippleOut 0.65s ease-out forwards",
            }}
          />
        ))}

        {/* Top row: badge + status */}
        <div className="relative z-10 w-full flex items-start justify-between">
          <motion.div
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
            style={{ background: partner.badgeBg, color: partner.badgeText }}
            animate={{ boxShadow: [`0 0 6px ${partner.glowColor}`, `0 0 20px ${partner.glowColor}`, `0 0 6px ${partner.glowColor}`] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          >
            {partner.badgeLabel === "Premium" ? <Star className="w-2.5 h-2.5 fill-current" /> : <Zap className="w-2.5 h-2.5 fill-current" />}
            {partner.badgeLabel}
          </motion.div>

          {isReady ? (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ duration: 1.1, repeat: Infinity }}
              />
              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wide">Live</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-500/12 border border-yellow-500/25">
              <AlertCircle className="w-3 h-3 text-yellow-400" />
              <span className="text-[9px] font-bold text-yellow-400 uppercase tracking-wide">Setup</span>
            </div>
          )}
        </div>

        {/* Center: floating logo */}
        <motion.div
          className="relative z-10 flex items-center justify-center"
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.div
            className="w-24 h-24 rounded-3xl overflow-hidden"
            animate={hovered ? { boxShadow: `0 0 60px ${partner.accentColor}90, 0 12px 40px rgba(0,0,0,0.5)` } : { boxShadow: `0 0 32px ${partner.glowColor}, 0 8px 28px rgba(0,0,0,0.4)` }}
            transition={{ duration: 0.25 }}
          >
            {partner.logoNode}
          </motion.div>
          {/* Pulsing glow halo */}
          <motion.div
            className="absolute rounded-full blur-2xl pointer-events-none"
            style={{ width: 130, height: 130, background: partner.accentColor + "55", zIndex: -1 }}
            animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0.9, 0.55] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>

        {/* Bottom: name + stats + CTA */}
        <div className="relative z-10 w-full space-y-2.5">
          <div>
            <p className="font-display font-black text-lg text-white leading-tight">{partner.name}</p>
            <p className="text-[11px] font-medium mt-0.5" style={{ color: partner.accentColor + "cc" }}>{partner.tagline}</p>
          </div>

          <div className="flex gap-2">
            <div
              className="flex-1 flex flex-col items-center py-2 rounded-2xl transition-colors duration-200"
              style={{
                background: hovered ? `${partner.accentColor}20` : `${partner.accentColor}10`,
                border: `1px solid ${partner.accentColor}${hovered ? "40" : "25"}`,
              }}
            >
              <Gift className="w-3.5 h-3.5 mb-0.5" style={{ color: partner.accentColor }} />
              <p className="font-bold text-xs text-white">{partner.offerCount}</p>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Offers</p>
            </div>
            <div
              className="flex-1 flex flex-col items-center py-2 rounded-2xl transition-colors duration-200"
              style={{
                background: hovered ? `${partner.accentColor}20` : `${partner.accentColor}10`,
                border: `1px solid ${partner.accentColor}${hovered ? "40" : "25"}`,
              }}
            >
              <TrendingUp className="w-3.5 h-3.5 mb-0.5" style={{ color: partner.accentColor }} />
              <p className="font-bold text-xs text-white">{partner.avgPayout}</p>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Avg Pay</p>
            </div>
          </div>

          {isReady ? (
            <>
              <motion.div
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl font-bold text-sm"
                animate={hovered
                  ? { boxShadow: `0 0 36px ${partner.glowColor.replace("0.3", "0.7")}`, scale: 1.02 }
                  : { boxShadow: `0 0 16px ${partner.glowColor}`, scale: 1 }}
                transition={{ duration: 0.2 }}
                style={{
                  background: `linear-gradient(135deg, ${partner.accentColor}, ${partner.accentColor}aa)`,
                  color: partner.badgeText === "#111" ? "#111" : "#fff",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? (
                  <><motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> Loading…</>
                ) : (
                  <>Open Offerwall <ChevronRight className="w-4 h-4" /></>
                )}
              </motion.div>
              {fetchError && (
                <p className="text-[10px] text-red-400 text-center mt-1">{fetchError}</p>
              )}
            </>
          ) : (
            <a
              href={partner.setupUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl font-bold text-xs border border-dashed"
              style={{ borderColor: partner.accentColor + "50", color: partner.accentColor }}
            >
              Connect {partner.name} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </motion.button>

      <AnimatePresence>
        {open && resolvedUrl && (
          <OfferwallModal
            embedUrl={resolvedUrl}
            title={partner.name}
            logoNode={partner.logoNode}
            onClose={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {feedOpen && partner.feedEndpoint && (
          <PixylabsFeedModal
            feedEndpoint={partner.feedEndpoint}
            title={partner.name}
            logoNode={partner.logoNode}
            accentColor={partner.accentColor}
            glowColor={partner.glowColor}
            onClose={() => setFeedOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ── Partner data ────────────────────────────────────────────────────────────
function buildPartners(): OfferwallPartner[] {
  return [
    {
      id: "adtowall",
      name: "AdTowall",
      tagline: "Top-converting offer network",
      accentColor: "#06b6d4",
      glowColor: "rgba(6,182,212,0.30)",
      badgeLabel: "Live",
      badgeBg: "linear-gradient(135deg, #0891b2, #06b6d4)",
      badgeText: "#fff",
      offerCount: "400+",
      avgPayout: "$6.50",
      bgPattern: "linear-gradient(145deg, #020f14 0%, #051e26 50%, #020f14 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center bg-white rounded-lg p-1">
          <img src={`${BASE}adtowall-logo.png`} alt="AdTowall" className="w-full h-full object-contain" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/adtowall-url`,
      setupUrl: "https://adtowall.com",
      envKey: "ADTOWALL_API_KEY",
      statusKey: "adtowall" as const,
    },
    {
      id: "pixylabs",
      name: "Pixylabs",
      tagline: "Creative offers, real rewards",
      accentColor: "#f97316",
      glowColor: "rgba(249,115,22,0.30)",
      badgeLabel: "Hot",
      badgeBg: "linear-gradient(135deg, #c2410c, #f97316)",
      badgeText: "#fff",
      offerCount: "245+",
      avgPayout: "$4.20",
      bgPattern: "linear-gradient(145deg, #1a0a00 0%, #2d1300 50%, #1a0a00 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center bg-white rounded-lg p-1">
          <img src={`${BASE}pixylabs-logo.png`} alt="Pixylabs" className="w-full h-full object-contain" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/pixylabs-url`,
      setupUrl: "https://offerwall.pixylabs.co",
      envKey: "PIXYLABS_APP_ID",
      statusKey: "pixylabs" as const,
    },
    {
      id: "offery",
      name: "Offery",
      tagline: "Surveys, installs & high-reward tasks",
      accentColor: "#00f0c8",
      glowColor: "rgba(0,240,200,0.30)",
      badgeLabel: "New",
      badgeBg: "linear-gradient(135deg, #00a88a, #00f0c8)",
      badgeText: "#000",
      offerCount: "350+",
      avgPayout: "$5.50",
      bgPattern: "linear-gradient(145deg, #001a16 0%, #002b22 50%, #001a16 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center bg-black rounded-lg p-2">
          <img src={`${BASE}offery-logo.png`} alt="Offery" className="w-full h-full object-contain" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/offery-url`,
      setupUrl: "https://offery.io",
      envKey: "OFFERY_APP_ID",
      statusKey: "offery" as const,
    },
    {
      id: "playtime",
      name: "Playtime Ads",
      tagline: "Play games & earn real rewards",
      accentColor: "#9333ea",
      glowColor: "rgba(147,51,234,0.35)",
      badgeLabel: "New",
      badgeBg: "linear-gradient(135deg, #7c3aed, #c026d3)",
      badgeText: "#fff",
      offerCount: "200+",
      avgPayout: "$3.80",
      bgPattern: "linear-gradient(145deg, #3b1f6e 0%, #5b2d9e 50%, #3b1f6e 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center" style={{ background: "#4a2080" }}>
          <img src={playtimeLogo} alt="Playtime Ads" className="w-full h-full object-contain p-2" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/playtime-url`,
      setupUrl: "https://playtimeads.com",
      envKey: "PLAYTIME_APP_ID",
      statusKey: "playtime" as const,
    },
    {
      id: "adswedmedia",
      name: "Adswedmedia",
      tagline: "Premium offers & high-converting campaigns",
      accentColor: "#00aaff",
      glowColor: "rgba(0,170,255,0.30)",
      badgeLabel: "New",
      badgeBg: "linear-gradient(135deg, #005c99, #00aaff)",
      badgeText: "#fff",
      offerCount: "200+",
      avgPayout: "$4.50",
      bgPattern: "linear-gradient(145deg, #00060f 0%, #001829 50%, #00060f 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center rounded-lg overflow-hidden" style={{ background: "#001829" }}>
          <img src={`${BASE}adswedmedia-logo.png`} alt="Adswedmedia" className="w-full h-full object-contain p-1" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/adswedmedia-url`,
      setupUrl: "https://adswedmedia.com",
      envKey: "ADSWEDMEDIA_API_KEY",
      statusKey: "adswedmedia" as const,
    },
    {
      id: "zadfly",
      name: "Zadfly",
      tagline: "Play. Earn. Fly.",
      accentColor: "#f59e0b",
      glowColor: "rgba(245,158,11,0.35)",
      badgeLabel: "New",
      badgeBg: "linear-gradient(135deg, #92400e, #f59e0b)",
      badgeText: "#111",
      offerCount: "250+",
      avgPayout: "$4.80",
      bgPattern: "linear-gradient(145deg, #0d0a00 0%, #1c1400 50%, #0d0a00 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center" style={{ background: "radial-gradient(circle, #1a1200 0%, #0a0800 100%)" }}>
          <img src={zadflyLogo} alt="Zadfly" className="w-4/5 h-4/5 object-contain" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/zadfly-url`,
      setupUrl: "https://zadfly.com",
      envKey: "ZADFLY_API_KEY",
      statusKey: "zadfly" as const,
    },
    {
      id: "flexwall",
      name: "FlexWall",
      tagline: "Flexible rewards, your way",
      accentColor: "#ffcc00",
      glowColor: "rgba(255,204,0,0.30)",
      badgeLabel: "Hot",
      badgeBg: "linear-gradient(135deg, #b8860b, #ffcc00)",
      badgeText: "#111",
      offerCount: "300+",
      avgPayout: "$5.20",
      bgPattern: "linear-gradient(145deg, #111008 0%, #1e1800 50%, #111008 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center" style={{ background: "#111" }}>
          <img src={`${BASE}flexwall-logo.png`} alt="FlexWall" className="w-full h-full object-contain p-1.5" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/flexwall-url`,
      setupUrl: "https://flexwall.io",
      envKey: "FLEXWALL_API_KEY",
      statusKey: "flexwall" as const,
    },
    {
      id: "taskwall",
      name: "Taskwall",
      tagline: "Complete tasks & earn big",
      accentColor: "#3b82f6",
      glowColor: "rgba(59,130,246,0.32)",
      badgeLabel: "New",
      badgeBg: "linear-gradient(135deg, #1d4ed8, #3b82f6)",
      badgeText: "#fff",
      offerCount: "200+",
      avgPayout: "$4.00",
      bgPattern: "linear-gradient(145deg, #02050f 0%, #071229 50%, #02050f 100%)",
      logoNode: (
        <div className="w-full h-full flex items-center justify-center rounded-lg overflow-hidden" style={{ background: "#0a1628" }}>
          <img src={`${BASE}taskwall-logo.png`} alt="Taskwall" className="w-full h-full object-contain p-1.5" />
        </div>
      ),
      embedUrl: undefined,
      apiEndpoint: `${API_BASE}/offerwall/taskwall-url`,
      setupUrl: "https://taskwall.io",
      envKey: "TASKWALL_APP_ID",
      statusKey: "taskwall" as const,
    },
  ];
}

// ── Main Offers page ────────────────────────────────────────────────────────
export default function Offers() {
  const [tab, setTab] = useState<Tab>("offerwall");
  const [category, setCategory] = useState<string>("");
  const { data, isLoading } = useListOffers({ category, limit: 50 });
  const { user } = useAuth();
  const builtInPartners = buildPartners();
  const offerwallStatus = useOfferwallStatus();
  const customNetworks = useCustomNetworks();
  const customPartners = customNetworks.map(buildCustomPartner);

  return (
    <AppLayout>
      <div className="space-y-6 pb-10">

        {/* Page Header */}
        <motion.div {...fadeUp(0)}>
          <h1 className="text-4xl font-display font-bold mb-2">Earn Money</h1>
          <p className="text-muted-foreground text-lg">Choose how you want to earn today.</p>
        </motion.div>

        {/* Tab switcher */}
        <motion.div {...fadeUp(0.06)} className="flex gap-3 flex-wrap">
          {[
            { id: "offerwall" as Tab, label: "Offerwall", icon: Layers },
            { id: "featured" as Tab, label: "Featured Offers", icon: LayoutGrid },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-semibold text-sm transition-all border ${
                tab === t.id
                  ? "bg-primary text-primary-foreground border-primary shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                  : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </motion.div>

        {/* ── OFFERWALL TAB ── */}
        <AnimatePresence mode="wait">
          {tab === "offerwall" && (
            <motion.div
              key="offerwall"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
            >
              {/* Big square partner tiles — always side by side */}
              <div className="grid grid-cols-2 gap-4">
                {builtInPartners.map((p, i) => (
                  <PartnerTile
                    key={p.id}
                    partner={p}
                    userId={user?.id}
                    delay={i * 0.08}
                    configured={offerwallStatus ? offerwallStatus[p.statusKey] : undefined}
                  />
                ))}
                {customPartners.map((p, i) => (
                  <PartnerTile
                    key={p.id}
                    partner={p}
                    userId={user?.id}
                    delay={(builtInPartners.length + i) * 0.08}
                    configured={true}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* ── FEATURED OFFERS TAB ── */}
          {tab === "featured" && (
            <motion.div
              key="featured"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="space-y-5"
            >
              {/* Category filters */}
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
                {CATEGORIES.map(c => {
                  const isActive = category === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setCategory(c.id)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-medium whitespace-nowrap transition-all border
                        ${isActive
                          ? "bg-primary text-primary-foreground border-primary shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                          : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
                        }`}
                    >
                      <c.icon className={`w-4 h-4 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                      {c.label}
                    </button>
                  );
                })}
              </div>

              {/* Offers Grid */}
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="h-48 bg-card rounded-3xl animate-pulse border border-border" />
                  ))}
                </div>
              ) : data?.items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-card rounded-3xl border border-border text-center px-4">
                  <Target className="w-14 h-14 text-muted-foreground mb-4 opacity-40" />
                  <h3 className="text-xl font-bold font-display mb-2">No offers found</h3>
                  <p className="text-muted-foreground max-w-md">No offers in this category right now. Try another or check back later.</p>
                </div>
              ) : (
                <motion.div
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: {},
                    visible: { transition: { staggerChildren: 0.06 } },
                  }}
                >
                  {data?.items.map(offer => (
                    <motion.div
                      key={offer.id}
                      variants={{
                        hidden: { opacity: 0, y: 18 },
                        visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" } },
                      }}
                    >
                      <OfferCard offer={offer} />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </AppLayout>
  );
}
