import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useEffect } from "react";
import { Percent, Save, RotateCcw, Zap, Gamepad2 } from "lucide-react"; // Gamepad2 used by Playtime

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");

interface Offerwall {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  glow: string;
}

const OFFERWALLS: Offerwall[] = [
  {
    id: "adtowall",
    name: "AdTowall",
    description: "Top-converting offer network",
    icon: <Zap size={22} />,
    color: "#06b6d4",
    glow: "rgba(6,182,212,0.35)",
  },
  {
    id: "playtime",
    name: "Playtime Ads",
    description: "Play games & earn real rewards",
    icon: <Gamepad2 size={22} />,
    color: "#9333ea",
    glow: "rgba(147,51,234,0.35)",
  },
  {
    id: "flexwall",
    name: "FlexWall",
    description: "Primary offerwall — surveys, app installs, and more",
    icon: <Zap size={22} />,
    color: "#f97316",
    glow: "rgba(249,115,22,0.35)",
  },
  {
    id: "zadfly",
    name: "Zadfly",
    description: "Play. Earn. Fly. — high-reward offerwall",
    icon: <Zap size={22} />,
    color: "#f59e0b",
    glow: "rgba(245,158,11,0.35)",
  },
  {
    id: "offery",
    name: "Offery",
    description: "Surveys, installs & high-reward tasks",
    icon: <Zap size={22} />,
    color: "#00f0c8",
    glow: "rgba(0,240,200,0.35)",
  },
  {
    id: "pixylabs",
    name: "Pixylabs",
    description: "Creative offers, real rewards",
    icon: <Zap size={22} />,
    color: "#f97316",
    glow: "rgba(249,115,22,0.35)",
  },
  {
    id: "adswedmedia",
    name: "Adswedmedia",
    description: "Premium offers & high-converting campaigns",
    icon: <Zap size={22} />,
    color: "#00aaff",
    glow: "rgba(0,170,255,0.35)",
  },
];

export default function AdminOfferwallRates() {
  const [rates, setRates] = useState<Record<string, number>>({ flexwall: 100, adtowall: 100, playtime: 100, zadfly: 100, offery: 100, pixylabs: 100, adswedmedia: 100 });
  const [draft, setDraft] = useState<Record<string, number>>({ flexwall: 100, adtowall: 100, playtime: 100, zadfly: 100, offery: 100, pixylabs: 100, adswedmedia: 100 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/admin/offerwall-rates`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        setRates(data);
        setDraft(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const isDirty = OFFERWALLS.some((ow) => (draft[ow.id] ?? 100) !== (rates[ow.id] ?? 100));

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/admin/offerwall-rates`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) throw new Error("Failed to save");
      const { rates: updated } = await res.json();
      setRates(updated);
      setDraft(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Could not save rates. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout requireAdmin>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
            style={{ background: "linear-gradient(135deg,#f97316,#ef4444)" }}
          >
            <Percent size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Offerwall Rates</h1>
            <p className="text-sm text-white/50">
              Set what percentage of each payout users actually receive
            </p>
          </div>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {OFFERWALLS.map((ow) => {
              const val = draft[ow.id] ?? 100;
              const userGets = (val / 100).toFixed(2);
              const platformGets = (1 - val / 100).toFixed(2);
              return (
                <div
                  key={ow.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4"
                  style={{ boxShadow: `0 0 20px ${ow.glow}` }}
                >
                  {/* Title row */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                      style={{ background: `${ow.color}22`, border: `1px solid ${ow.color}44`, color: ow.color }}
                    >
                      {ow.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white">{ow.name}</p>
                      <p className="text-xs text-white/45 truncate">{ow.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-white">{val}%</p>
                      <p className="text-xs text-white/40">user rate</p>
                    </div>
                  </div>

                  {/* Slider */}
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, [ow.id]: Number(e.target.value) }))
                      }
                      className="w-full h-2 rounded-full appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${ow.color} ${val}%, rgba(255,255,255,0.12) ${val}%)`,
                        accentColor: ow.color,
                      }}
                    />
                    <div className="flex justify-between text-xs text-white/35">
                      <span>0%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  {/* Breakdown */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl bg-white/5 p-3 text-center">
                      <p className="text-xs text-white/40 mb-1">User receives</p>
                      <p className="text-lg font-bold" style={{ color: ow.color }}>
                        ${userGets}
                      </p>
                      <p className="text-xs text-white/30">per $1.00 payout</p>
                    </div>
                    <div className="rounded-xl bg-white/5 p-3 text-center">
                      <p className="text-xs text-white/40 mb-1">Platform keeps</p>
                      <p className="text-lg font-bold text-white/60">${platformGets}</p>
                      <p className="text-xs text-white/30">per $1.00 payout</p>
                    </div>
                  </div>

                  {/* Quick presets */}
                  <div className="flex gap-2 flex-wrap">
                    {[50, 60, 70, 80, 90, 100].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => setDraft((prev) => ({ ...prev, [ow.id]: preset }))}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                          val === preset
                            ? "text-white"
                            : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                        }`}
                        style={val === preset ? { background: ow.color } : {}}
                      >
                        {preset}%
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-red-400 text-center">{error}</p>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setDraft(rates)}
            disabled={!isDirty || saving}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 text-white/60 text-sm font-medium hover:bg-white/10 hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: isDirty ? "linear-gradient(135deg,#22c55e,#16a34a)" : "rgba(255,255,255,0.08)", color: isDirty ? "white" : "rgba(255,255,255,0.35)" }}
          >
            <Save size={14} />
            {saving ? "Saving…" : saved ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
