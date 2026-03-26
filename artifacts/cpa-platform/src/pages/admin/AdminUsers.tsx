import { AppLayout } from "@/components/layout/AppLayout";
import {
  useAdminListUsers,
  useAdminUpdateUserStatus,
  type AdminListUsersStatus,
  type UpdateUserStatusRequestStatus,
} from "@workspace/api-client-react";
import { useState } from "react";
import { format } from "date-fns";
import { ShieldCheck, ShieldAlert, ShieldX, Search, Download, Trophy, Star, Zap, Flame, PlusCircle, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toPoints } from "@/lib/points";

const BASE = import.meta.env.BASE_URL;

type UserLevel = { label: string; color: string; bg: string; icon: React.ReactNode };

function getUserLevel(totalEarned: number): UserLevel {
  if (totalEarned >= 200) return { label: "Legend", color: "#f59e0b", bg: "rgba(245,158,11,0.15)", icon: <Flame className="w-3 h-3" /> };
  if (totalEarned >= 50)  return { label: "Elite",  color: "#a855f7", bg: "rgba(168,85,247,0.15)", icon: <Trophy className="w-3 h-3" /> };
  if (totalEarned >= 5)   return { label: "Pro",    color: "#3b82f6", bg: "rgba(59,130,246,0.15)",  icon: <Star className="w-3 h-3" /> };
  return                           { label: "Beginner", color: "#6b7280", bg: "rgba(107,114,128,0.15)", icon: <Zap className="w-3 h-3" /> };
}

type AdjustModalState = {
  userId: string;
  userName: string;
  currentBalance: number;
} | null;

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const { data, isLoading } = useAdminListUsers({
    limit: 50,
    search: search || undefined,
    status: (statusFilter || undefined) as AdminListUsersStatus | undefined,
  });
  const updateStatus = useAdminUpdateUserStatus();

  const [adjustModal, setAdjustModal] = useState<AdjustModalState>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustNote, setAdjustNote] = useState("");
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const handleStatusChange = async (userId: string, status: string) => {
    if (!confirm(`Set user status to "${status}"?`)) return;
    await updateStatus.mutateAsync({ userId, data: { status: status as UpdateUserStatusRequestStatus } });
    queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
  };

  const openAdjustModal = (userId: string, name: string, balance: number) => {
    setAdjustModal({ userId, userName: name, currentBalance: balance });
    setAdjustAmount("");
    setAdjustNote("");
    setAdjustError(null);
  };

  const closeAdjustModal = () => {
    setAdjustModal(null);
    setAdjustError(null);
  };

  const handleAdjustBalance = async () => {
    if (!adjustModal) return;
    const amount = parseFloat(adjustAmount);
    if (isNaN(amount) || amount === 0) {
      setAdjustError("Enter a valid non-zero amount. Use negative to deduct.");
      return;
    }
    setAdjustLoading(true);
    setAdjustError(null);
    try {
      const res = await fetch(`${BASE}api/admin/users/${adjustModal.userId}/adjust-balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ amount, note: adjustNote || undefined }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to adjust balance");
      }
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      closeAdjustModal();
    } catch (err) {
      setAdjustError(err instanceof Error ? err.message : "Failed to adjust balance");
    } finally {
      setAdjustLoading(false);
    }
  };

  const getRiskColor = (score: number) => {
    if (score >= 70) return "text-destructive";
    if (score >= 40) return "text-yellow-500";
    return "text-primary";
  };

  const handleExportCSV = () => {
    if (!data?.items.length) return;
    const headers = ["Name", "Email", "Balance", "Total Earned", "Total Withdrawn", "Level", "Status", "Risk Score", "Joined"];
    const rows = data.items.map(u => {
      const level = getUserLevel((u as any).totalEarned ?? 0);
      return [
        `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim(),
        u.email,
        `$${u.balance.toFixed(2)}`,
        `$${((u as any).totalEarned ?? 0).toFixed(2)}`,
        `$${((u as any).totalWithdrawn ?? 0).toFixed(2)}`,
        level.label,
        u.status,
        u.riskScore,
        format(new Date(u.createdAt), "yyyy-MM-dd"),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `winwi-users-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold mb-2">User Management</h1>
            <p className="text-muted-foreground">Review and manage user accounts on the platform.</p>
          </div>
          <button
            onClick={handleExportCSV}
            disabled={!data?.items.length}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 text-primary text-sm font-semibold hover:bg-primary/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed border border-primary/20 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by email or name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-background border border-border rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-background border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="warned">Warned</option>
            <option value="banned">Banned</option>
          </select>
        </div>

        <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Level</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Balance</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Total Earned</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Risk</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Joined</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                ) : data?.items.length === 0 ? (
                  <tr><td colSpan={8} className="p-12 text-center text-muted-foreground">No users found.</td></tr>
                ) : data?.items.map(user => {
                  const totalEarned = (user as any).totalEarned ?? 0;
                  const level = getUserLevel(totalEarned);
                  const displayName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email;
                  return (
                    <tr key={user.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-foreground">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                        {user.isAdmin && <span className="text-xs text-accent font-medium">Admin</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold"
                          style={{ background: level.bg, color: level.color }}
                        >
                          {level.icon}
                          {level.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-primary">${user.balance.toFixed(2)}</div>
                        <div className="text-[10px] text-muted-foreground">{Math.round(toPoints(user.balance)).toLocaleString()} pts</div>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-foreground">${totalEarned.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span className={`font-bold ${getRiskColor(user.riskScore)}`}>{user.riskScore}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                          user.status === 'active' ? 'bg-primary/10 text-primary' :
                          user.status === 'warned' ? 'bg-yellow-500/10 text-yellow-500' :
                          'bg-destructive/10 text-destructive'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {format(new Date(user.createdAt), "MMM d, yyyy")}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            title="Add / deduct points"
                            onClick={() => openAdjustModal(user.id, displayName, user.balance)}
                            className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          >
                            <PlusCircle className="w-4 h-4" />
                          </button>
                          {user.status !== 'warned' && (
                            <button
                              title="Warn user"
                              onClick={() => handleStatusChange(user.id, 'warned')}
                              className="p-2 text-yellow-500 hover:bg-yellow-500/10 rounded-lg transition-colors"
                            >
                              <ShieldAlert className="w-4 h-4" />
                            </button>
                          )}
                          {user.status !== 'banned' && (
                            <button
                              title="Ban user"
                              onClick={() => handleStatusChange(user.id, 'banned')}
                              className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                            >
                              <ShieldX className="w-4 h-4" />
                            </button>
                          )}
                          {user.status !== 'active' && (
                            <button
                              title="Restore user"
                              onClick={() => handleStatusChange(user.id, 'active')}
                              className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data && (
            <div className="px-6 py-4 border-t border-border text-sm text-muted-foreground flex items-center justify-between">
              <span>Showing {data.items.length} of {data.total} users</span>
              <div className="flex items-center gap-4 text-xs">
                {[
                  { label: "Beginner", color: "#6b7280" },
                  { label: "Pro", color: "#3b82f6" },
                  { label: "Elite", color: "#a855f7" },
                  { label: "Legend", color: "#f59e0b" },
                ].map(l => (
                  <span key={l.label} className="flex items-center gap-1" style={{ color: l.color }}>
                    ● {l.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Adjust Balance Modal ── */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold font-display">Adjust Balance</h2>
                <p className="text-sm text-muted-foreground mt-0.5">{adjustModal.userName}</p>
              </div>
              <button onClick={closeAdjustModal} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-4 p-3 bg-secondary/50 rounded-xl flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Current balance</span>
              <div className="text-right">
                <span className="font-bold text-primary">${adjustModal.currentBalance.toFixed(2)}</span>
                <span className="block text-[10px] text-muted-foreground">{Math.round(toPoints(adjustModal.currentBalance)).toLocaleString()} pts</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold">
                  Amount in $ <span className="font-normal text-muted-foreground">(negative to deduct)</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground font-bold pointer-events-none">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={adjustAmount}
                    onChange={e => setAdjustAmount(e.target.value)}
                    placeholder="0.00"
                    autoFocus
                    className="w-full bg-background border-2 border-border rounded-xl py-3 pl-8 pr-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  />
                </div>
                {adjustAmount && !isNaN(parseFloat(adjustAmount)) && (
                  <p className="text-xs text-muted-foreground pl-1">
                    = {Math.round(toPoints(Math.abs(parseFloat(adjustAmount)))).toLocaleString()} pts
                    {parseFloat(adjustAmount) < 0 ? " deducted" : " added"}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Note <span className="font-normal text-muted-foreground">(optional, sent to user)</span></label>
                <input
                  type="text"
                  value={adjustNote}
                  onChange={e => setAdjustNote(e.target.value)}
                  placeholder="e.g. Bonus reward, correction..."
                  className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                />
              </div>

              {adjustError && (
                <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-xl p-3">{adjustError}</p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  onClick={closeAdjustModal}
                  className="flex-1 py-3 rounded-xl border border-border text-sm font-semibold hover:bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAdjustBalance}
                  disabled={adjustLoading || !adjustAmount}
                  className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                >
                  {adjustLoading ? "Saving…" : "Apply"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
