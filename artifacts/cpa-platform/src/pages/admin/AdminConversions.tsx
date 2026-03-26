import { AppLayout } from "@/components/layout/AppLayout";
import { useAdminListConversions, type AdminListConversionsStatus } from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Clock, XCircle, Activity } from "lucide-react";
import { useState } from "react";

export default function AdminConversions() {
  const [statusFilter, setStatusFilter] = useState("");
  const { data, isLoading } = useAdminListConversions({ limit: 50, status: (statusFilter || undefined) as AdminListConversionsStatus | undefined });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="w-4 h-4 text-primary" />;
      case "rejected": return <XCircle className="w-4 h-4 text-destructive" />;
      default: return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed": return "bg-primary/10 text-primary";
      case "rejected": return "bg-destructive/10 text-destructive";
      default: return "bg-yellow-500/10 text-yellow-500";
    }
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Activity className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-4xl font-display font-bold mb-1">Conversions</h1>
              <p className="text-muted-foreground">Track all offer completions and postback events.</p>
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-background border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-primary"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">ID</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Offer</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">User ID</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                ) : data?.items.length === 0 ? (
                  <tr><td colSpan={6} className="p-12 text-center text-muted-foreground">No conversions found.</td></tr>
                ) : data?.items.map(conversion => (
                  <tr key={conversion.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-muted-foreground">#{conversion.id}</td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-sm text-foreground">{conversion.offerTitle}</p>
                      <p className="text-xs text-muted-foreground font-mono">{conversion.clickId.slice(0, 12)}...</p>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-muted-foreground">{conversion.userId.slice(0, 16)}...</td>
                    <td className="px-6 py-4 font-bold text-primary">${conversion.amount.toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(conversion.status)}
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${getStatusBadge(conversion.status)}`}>
                          {conversion.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {format(new Date(conversion.createdAt), "MMM d, yyyy HH:mm")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data && (
            <div className="px-6 py-4 border-t border-border text-sm text-muted-foreground">
              {data.total} total conversions
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
