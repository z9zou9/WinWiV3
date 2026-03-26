import { AppLayout } from "@/components/layout/AppLayout";
import { useAdminListFraudEvents } from "@workspace/api-client-react";
import { format } from "date-fns";
import { ShieldAlert, AlertOctagon, AlertTriangle, Info } from "lucide-react";

export default function AdminFraud() {
  const { data, isLoading } = useAdminListFraudEvents({ limit: 50 });

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "high": return <AlertOctagon className="w-5 h-5 text-destructive" />;
      case "medium": return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "high": return "bg-destructive/10 text-destructive";
      case "medium": return "bg-yellow-500/10 text-yellow-500";
      default: return "bg-blue-500/10 text-blue-400";
    }
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-destructive" />
          </div>
          <div>
            <h1 className="text-4xl font-display font-bold mb-1">Fraud Monitoring</h1>
            <p className="text-muted-foreground">Detected fraud signals and suspicious activity.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-card rounded-2xl animate-pulse border border-border" />)}
          </div>
        ) : data?.items.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-3xl border border-border">
            <ShieldAlert className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">No fraud events detected.</p>
          </div>
        ) : (
          <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-secondary/50 border-b border-border">
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Event</th>
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Severity</th>
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Details</th>
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Detected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data?.items.map(event => (
                    <tr key={event.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {getSeverityIcon(event.severity)}
                          <span className="font-medium text-sm capitalize">{event.type.replace(/_/g, ' ')}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-foreground">{event.userEmail ?? "Unknown"}</p>
                        <p className="text-xs text-muted-foreground font-mono">{event.userId.slice(0, 12)}...</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${getSeverityBadge(event.severity)}`}>
                          {event.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground max-w-[280px]">
                        <p className="line-clamp-2">{event.details}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${event.resolved ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                          {event.resolved ? 'Resolved' : 'Open'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {format(new Date(event.createdAt), "MMM d, yyyy HH:mm")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && (
              <div className="px-6 py-4 border-t border-border text-sm text-muted-foreground">
                {data.total} total events
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
