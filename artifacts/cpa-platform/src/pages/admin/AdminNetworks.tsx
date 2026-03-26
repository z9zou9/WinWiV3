import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, ToggleLeft, ToggleRight, Copy, Check, Globe, X, Upload } from "lucide-react";

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");
const DOMAIN = window.location.hostname === "localhost" ? "https://winwi.site" : `${window.location.protocol}//${window.location.hostname}`;

interface Network {
  id: number;
  key: string;
  name: string;
  logoData: string | null;
  accentColor: string;
  iframeUrlTemplate: string;
  apiKey: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

const EMPTY_FORM = {
  name: "",
  key: "",
  logoData: "",
  accentColor: "#6366f1",
  iframeUrlTemplate: "",
  apiKey: "",
};

function postbackUrl(key: string) {
  return `${DOMAIN}/api/postback/custom/${key}?user_id={USER_ID}&payout={PAYOUT}&txid={TXN_ID}`;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
      title="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
    </button>
  );
}

export default function AdminNetworks() {
  const [networks, setNetworks] = useState<Network[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    const r = await fetch(`${API_BASE}/admin/networks`, { credentials: "include" });
    if (r.ok) setNetworks(await r.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm(f => ({ ...f, logoData: reader.result as string }));
    reader.readAsDataURL(file);
  }

  function autoKey(name: string) {
    return name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  }

  async function handleSave() {
    setError(null);
    if (!form.name.trim() || !form.iframeUrlTemplate.trim()) {
      setError("Name and Offerwall URL are required.");
      return;
    }
    setSaving(true);
    const r = await fetch(`${API_BASE}/admin/networks`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        key: form.key.trim() || autoKey(form.name),
        logoData: form.logoData || null,
        apiKey: form.apiKey || null,
      }),
    });
    const data = await r.json();
    if (!r.ok) { setError(data.error ?? "Failed to save"); setSaving(false); return; }
    setSaving(false);
    setShowModal(false);
    setForm(EMPTY_FORM);
    load();
  }

  async function toggleActive(net: Network) {
    await fetch(`${API_BASE}/admin/networks/${net.id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !net.isActive }),
    });
    load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this network? Users will no longer see it.")) return;
    setDeletingId(id);
    await fetch(`${API_BASE}/admin/networks/${id}`, { method: "DELETE", credentials: "include" });
    setDeletingId(null);
    load();
  }

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold mb-1">Offerwall Networks</h1>
            <p className="text-muted-foreground">Add, remove, or toggle custom offerwall networks. They appear live on the Earn page instantly.</p>
          </div>
          <button
            onClick={() => { setForm(EMPTY_FORM); setError(null); setShowModal(true); }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff", boxShadow: "0 4px 20px rgba(99,102,241,0.4)" }}
          >
            <Plus className="w-4 h-4" /> Add Network
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-28 bg-card rounded-2xl animate-pulse border border-border" />)}
          </div>
        ) : networks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Globe className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <p className="text-lg font-semibold text-muted-foreground">No custom networks yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">Click "Add Network" to add your first one.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {networks.map(net => (
              <div
                key={net.id}
                className="bg-card rounded-2xl border border-border p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                style={{ borderLeft: `4px solid ${net.accentColor}` }}
              >
                {/* Logo */}
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border border-border"
                  style={{ background: net.accentColor + "22" }}>
                  {net.logoData ? (
                    <img src={net.logoData} alt={net.name} className="w-full h-full object-contain p-1" />
                  ) : (
                    <span className="text-xl font-black" style={{ color: net.accentColor }}>{net.name[0]}</span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-bold text-base">{net.name}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full font-mono" style={{ background: net.accentColor + "22", color: net.accentColor }}>
                      {net.key}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${net.isActive ? "bg-emerald-500/15 text-emerald-400" : "bg-yellow-500/15 text-yellow-400"}`}>
                      {net.isActive ? "LIVE" : "HIDDEN"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono bg-secondary/50 rounded-lg px-3 py-1.5 max-w-full overflow-hidden">
                    <span className="truncate">{postbackUrl(net.key)}</span>
                    <CopyButton text={postbackUrl(net.key)} />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleActive(net)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all border"
                    style={{ borderColor: net.isActive ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.1)", color: net.isActive ? "#10b981" : "#888" }}
                    title={net.isActive ? "Click to hide" : "Click to show"}
                  >
                    {net.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    {net.isActive ? "Live" : "Hidden"}
                  </button>
                  <button
                    onClick={() => handleDelete(net.id)}
                    disabled={deletingId === net.id}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-red-400 hover:bg-red-500/15 transition-colors border border-red-500/20"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Instructions */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-bold text-base mb-3 flex items-center gap-2"><Globe className="w-4 h-4 text-primary" />How Postback URLs work</h3>
          <p className="text-sm text-muted-foreground mb-3">When you add a network, use this postback URL format in their dashboard. Replace the placeholders with the variables their system provides:</p>
          <div className="font-mono text-xs bg-secondary/60 rounded-xl p-4 text-muted-foreground break-all">
            {`${DOMAIN}/api/postback/custom/{network-key}?user_id={THEIR_USER_ID_VAR}&payout={THEIR_PAYOUT_VAR}&txid={THEIR_TXN_VAR}`}
          </div>
          <p className="text-xs text-muted-foreground mt-3">Each network row above shows its exact postback URL ready to copy.</p>
        </div>
      </div>

      {/* Add Network Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}>
          <div className="bg-card rounded-2xl border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="font-display font-bold text-lg">Add New Network</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-sm text-red-400">{error}</div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-1.5">Network Name *</label>
                <input
                  className="w-full bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                  placeholder="e.g. OfferToro"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value, key: f.key || autoKey(e.target.value) }))}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Network Key (auto-generated, must be unique)</label>
                <input
                  className="w-full bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary font-mono"
                  placeholder="e.g. offertoro"
                  value={form.key}
                  onChange={e => setForm(f => ({ ...f, key: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Used in the postback URL. Lowercase letters, numbers, dashes only.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Offerwall URL Template *</label>
                <input
                  className="w-full bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary font-mono"
                  placeholder="https://partner.com/wall?app={apiKey}&user={userId}"
                  value={form.iframeUrlTemplate}
                  onChange={e => setForm(f => ({ ...f, iframeUrlTemplate: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Use <code className="text-primary">{"{userId}"}</code> and <code className="text-primary">{"{apiKey}"}</code> as placeholders.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">API Key / App ID</label>
                <input
                  className="w-full bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                  placeholder="Your API key from the network dashboard"
                  value={form.apiKey}
                  onChange={e => setForm(f => ({ ...f, apiKey: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Replaces <code className="text-primary">{"{apiKey}"}</code> in the URL template above.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Accent Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="w-12 h-12 rounded-xl border border-border cursor-pointer bg-secondary"
                    value={form.accentColor}
                    onChange={e => setForm(f => ({ ...f, accentColor: e.target.value }))}
                  />
                  <input
                    className="flex-1 bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary font-mono"
                    value={form.accentColor}
                    onChange={e => setForm(f => ({ ...f, accentColor: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">Logo</label>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                <div className="flex items-center gap-3">
                  {form.logoData && (
                    <img src={form.logoData} alt="" className="w-14 h-14 rounded-xl object-contain border border-border bg-secondary/50 p-1" />
                  )}
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-dashed border-border hover:border-primary hover:text-primary transition-colors"
                  >
                    <Upload className="w-4 h-4" /> {form.logoData ? "Change Logo" : "Upload Logo"}
                  </button>
                  {form.logoData && (
                    <button onClick={() => setForm(f => ({ ...f, logoData: "" }))} className="text-xs text-red-400 hover:underline">Remove</button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">PNG, JPG, SVG. Shown on the Earn page tile.</p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-border hover:bg-secondary transition-colors">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:-translate-y-0.5 disabled:opacity-60"
                style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", boxShadow: "0 4px 20px rgba(99,102,241,0.4)" }}
              >
                {saving ? "Saving…" : "Add Network"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
