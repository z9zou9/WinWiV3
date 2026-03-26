import { AppLayout } from "@/components/layout/AppLayout";
import { format } from "date-fns";
import { ScrollText, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useAdminGetLogs } from "@workspace/api-client-react";

function actionLabel(action: string): string {
  return action.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function actionColor(action: string): string {
  if (action.includes("delete") || action.includes("ban")) return "text-destructive";
  if (action.includes("warn")) return "text-yellow-500";
  if (action.includes("create")) return "text-primary";
  return "text-muted-foreground";
}

export default function AdminLogs() {
  const [page, setPage] = useState(1);
  const limit = 50;

  const { data, isLoading } = useAdminGetLogs({ page, limit });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = total > 0 ? Math.ceil(total / limit) : 1;

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">System Logs</h1>
          <p className="text-muted-foreground">Audit trail of all admin actions.</p>
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="p-16 text-center text-muted-foreground">Loading logs...</div>
          ) : !items.length ? (
            <div className="p-16 text-center">
              <ScrollText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No admin actions recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Time</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Admin</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Action</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Target</th>
                    <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((log) => (
                    <tr key={log.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                        {log.createdAt ? format(new Date(log.createdAt), "MMM d, HH:mm:ss") : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm">{log.adminId}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-medium ${actionColor(log.action)}`}>
                          {actionLabel(log.action)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {log.targetType && log.targetId ? (
                          <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">
                            {log.targetType}#{log.targetId}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground max-w-xs truncate">
                        {log.details ? JSON.stringify(log.details) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages} ({total} entries)
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-2 rounded-lg border border-border hover:bg-muted/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded-lg border border-border hover:bg-muted/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
