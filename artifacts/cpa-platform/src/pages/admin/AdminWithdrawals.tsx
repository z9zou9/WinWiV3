import { AppLayout } from "@/components/layout/AppLayout";
import { useAdminListWithdrawals, useAdminUpdateWithdrawalStatus } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Check, X, Wallet, AlertTriangle, Clock, DollarSign } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminWithdrawals() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const { data, isLoading } = useAdminListWithdrawals({ limit: 50 });
  const updateStatus = useAdminUpdateWithdrawalStatus();

  const handleAction = async (id: number, status: "approved" | "rejected") => {
    if (confirm(`Are you sure you want to mark this as ${status}?`)) {
      await updateStatus.mutateAsync({ withdrawalId: id, data: { status } });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
    }
  };

  const filtered = statusFilter
    ? data?.items.filter(r => r.status === statusFilter) ?? []
    : data?.items ?? [];

  const pendingItems = data?.items.filter(r => r.status === "pending") ?? [];
  const pendingTotal = pendingItems.reduce((s, r) => s + r.amount, 0);
  const largeCount = pendingItems.filter(r => r.amount >= 50).length;

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Withdrawal Queue</h1>
          <p className="text-muted-foreground">Review and process user cashout requests.</p>
        </div>

        {/* Summary bar */}
        {!isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pending requests</p>
                <p className="text-xl font-bold text-foreground">{pendingItems.length}</p>
              </div>
            </div>
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total pending value</p>
                <p className="text-xl font-bold text-foreground">${pendingTotal.toFixed(2)}</p>
              </div>
            </div>
            <div className={`bg-card rounded-2xl border p-4 flex items-center gap-3 ${largeCount > 0 ? "border-orange-500/40 bg-orange-500/5" : "border-border"}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${largeCount > 0 ? "bg-orange-500/15" : "bg-secondary"}`}>
                <AlertTriangle className={`w-5 h-5 ${largeCount > 0 ? "text-orange-400" : "text-muted-foreground"}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Large requests (&gt;$50)</p>
                <p className={`text-xl font-bold ${largeCount > 0 ? "text-orange-400" : "text-foreground"}`}>{largeCount}</p>
              </div>
            </div>
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-3 flex-wrap">
          {["", "pending", "approved", "rejected"].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
                statusFilter === s
                  ? s === "pending"   ? "bg-yellow-500 text-black border-yellow-500"
                  : s === "approved"  ? "bg-primary text-primary-foreground border-primary"
                  : s === "rejected"  ? "bg-destructive text-destructive-foreground border-destructive"
                  : "bg-foreground text-background border-foreground"
                  : "bg-card text-muted-foreground border-border hover:bg-secondary"
              }`}
            >
              {s === "" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Method & Address</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="p-12 text-center text-muted-foreground">No requests found.</td></tr>
                ) : filtered.map(req => {
                  const isLarge = req.amount >= 50;
                  return (
                    <motion.tr
                      key={req.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className={`hover:bg-secondary/30 transition-colors ${isLarge && req.status === "pending" ? "bg-orange-500/5" : ""}`}
                    >
                      <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(req.createdAt), "MMM d, yyyy HH:mm")}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-foreground">{req.userEmail || req.userId.substring(0, 8) + '...'}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">${req.amount.toFixed(2)}</span>
                          {isLarge && req.status === "pending" && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold bg-orange-500/15 text-orange-400">
                              <AlertTriangle className="w-3 h-3" />
                              Large
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <p className="text-xs font-bold uppercase">{req.method.replace('crypto_', '')}</p>
                            <p className="text-xs font-mono text-muted-foreground max-w-[200px] truncate" title={req.address}>{req.address}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                          req.status === 'approved' ? 'bg-primary/10 text-primary' :
                          req.status === 'rejected' ? 'bg-destructive/10 text-destructive' :
                          'bg-yellow-500/10 text-yellow-500'
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {req.status === 'pending' && (
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => handleAction(req.id, "approved")} className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors border border-primary/20" title="Approve">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleAction(req.id, "rejected")} className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors border border-destructive/20" title="Reject">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
