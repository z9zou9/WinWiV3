import { AppLayout } from "@/components/layout/AppLayout";
import { useState } from "react";
import { Search, Send, CheckCircle2, AlertCircle, Coins } from "lucide-react";
import { toPoints, toDollars } from "@/lib/points";

const BASE = import.meta.env.BASE_URL;

type FoundUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  balance: number;
  status: string;
};

export default function AdminSendPoints() {
  const [emailQuery, setEmailQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundUser, setFoundUser] = useState<FoundUser | null>(null);

  const [pointsInput, setPointsInput] = useState("");
  const [note, setNote] = useState("");
  const [sendLoading, setSendLoading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailQuery.trim()) return;
    setSearchLoading(true);
    setSearchError(null);
    setFoundUser(null);
    setSendSuccess(null);
    setSendError(null);
    try {
      const res = await fetch(
        `${BASE}api/admin/users?search=${encodeURIComponent(emailQuery.trim())}&limit=1`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      if (!data.items?.length) {
        setSearchError("No user found with that email.");
      } else {
        setFoundUser(data.items[0]);
        setPointsInput("");
        setNote("");
      }
    } catch {
      setSearchError("Failed to search. Make sure you are logged in as admin.");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foundUser) return;
    const pts = parseFloat(pointsInput);
    if (isNaN(pts) || pts === 0) {
      setSendError("Enter a valid point amount (negative to deduct).");
      return;
    }
    const dollarAmount = toDollars(pts);
    setSendLoading(true);
    setSendError(null);
    setSendSuccess(null);
    try {
      const res = await fetch(
        `${BASE}api/admin/users/${foundUser.id}/adjust-balance`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ amount: dollarAmount, note: note || undefined }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to send points");
      }
      const updated = await res.json();
      setFoundUser(prev => prev ? { ...prev, balance: updated.balance } : prev);
      setSendSuccess(
        `Successfully ${pts > 0 ? "added" : "deducted"} ${Math.abs(pts).toLocaleString()} pts (${pts > 0 ? "+" : ""}$${dollarAmount.toFixed(2)}) ${pts > 0 ? "to" : "from"} ${foundUser.email}. A notification was sent to the user.`
      );
      setPointsInput("");
      setNote("");
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Failed to send points");
    } finally {
      setSendLoading(false);
    }
  };

  const dollarPreview = pointsInput && !isNaN(parseFloat(pointsInput))
    ? toDollars(parseFloat(pointsInput))
    : null;

  return (
    <AppLayout requireAdmin>
      <div className="max-w-xl mx-auto space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Send Points</h1>
          <p className="text-muted-foreground">Search a user by email and add or deduct points from their account.</p>
        </div>

        {/* ── Step 1: Search user ── */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-xl space-y-5">
          <h2 className="text-lg font-bold font-display flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            Step 1 — Find User by Email
          </h2>
          <form onSubmit={handleSearch} className="flex gap-3">
            <input
              type="email"
              value={emailQuery}
              onChange={e => setEmailQuery(e.target.value)}
              placeholder="user@example.com"
              className="flex-1 bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
              required
            />
            <button
              type="submit"
              disabled={searchLoading}
              className="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity whitespace-nowrap"
            >
              {searchLoading ? "Searching…" : "Search"}
            </button>
          </form>
          {searchError && (
            <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {searchError}
            </div>
          )}
          {foundUser && (
            <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-foreground">
                  {foundUser.firstName || foundUser.lastName
                    ? `${foundUser.firstName ?? ""} ${foundUser.lastName ?? ""}`.trim()
                    : "—"}
                </p>
                <p className="text-sm text-muted-foreground">{foundUser.email}</p>
                <span className={`text-xs font-bold uppercase mt-1 inline-block px-2 py-0.5 rounded ${
                  foundUser.status === "active" ? "bg-primary/10 text-primary" :
                  foundUser.status === "warned" ? "bg-yellow-500/10 text-yellow-500" :
                  "bg-destructive/10 text-destructive"
                }`}>{foundUser.status}</span>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-black text-primary">{Math.round(toPoints(foundUser.balance)).toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">${foundUser.balance.toFixed(2)}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Step 2: Send points ── */}
        {foundUser && (
          <div className="bg-card border border-border rounded-3xl p-6 shadow-xl space-y-5">
            <h2 className="text-lg font-bold font-display flex items-center gap-2">
              <Coins className="w-5 h-5 text-primary" />
              Step 2 — Send Points
            </h2>
            <form onSubmit={handleSend} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold">
                  Points amount <span className="font-normal text-muted-foreground">(use negative to deduct)</span>
                </label>
                <input
                  type="number"
                  step="1"
                  value={pointsInput}
                  onChange={e => setPointsInput(e.target.value)}
                  placeholder="e.g. 500"
                  autoFocus
                  className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                />
                {dollarPreview !== null && (
                  <p className="text-xs text-muted-foreground pl-1">
                    = ${Math.abs(dollarPreview).toFixed(2)}{" "}
                    {parseFloat(pointsInput) > 0 ? "added to" : "deducted from"} balance
                    {" "}· new balance will be{" "}
                    <span className="text-primary font-semibold">
                      {Math.round(toPoints(foundUser.balance + dollarPreview)).toLocaleString()} pts
                    </span>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">
                  Note <span className="font-normal text-muted-foreground">(optional — shown to user in notification)</span>
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="e.g. Bonus reward, referral bonus, correction…"
                  className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                />
              </div>

              {sendError && (
                <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 border border-destructive/20 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {sendError}
                </div>
              )}
              {sendSuccess && (
                <div className="flex items-start gap-2 text-primary text-sm p-3 bg-primary/10 border border-primary/20 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  {sendSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={sendLoading || !pointsInput}
                className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-bold text-lg flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] disabled:opacity-50 disabled:cursor-not-allowed transition-shadow"
              >
                <Send className="w-5 h-5" />
                {sendLoading ? "Sending…" : "Send Points"}
              </button>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
