import { AppLayout } from "@/components/layout/AppLayout";
import { useGetMyActivity } from "@workspace/api-client-react";
import { format } from "date-fns";
import { MousePointerClick, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatPoints } from "@/lib/points";

export default function Activity() {
  const { data, isLoading } = useGetMyActivity({ limit: 50 });

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'click': return <MousePointerClick className="w-4 h-4 text-blue-400" />;
      case 'conversion': return <ArrowDownRight className="w-4 h-4 text-primary" />;
      case 'withdrawal': return <ArrowUpRight className="w-4 h-4 text-destructive" />;
      default: return null;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Activity Log</h1>
          <p className="text-muted-foreground">Track all your clicks, completed offers, and withdrawals.</p>
        </div>

        <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Description</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider text-right">Amount</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-6 py-4"><div className="h-6 bg-secondary rounded animate-pulse" /></td>
                    </tr>
                  ))
                ) : data?.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No activity found.</td>
                  </tr>
                ) : (
                  data?.items.map(item => (
                    <tr key={item.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(item.createdAt), "MMM d, yyyy HH:mm")}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            item.type === 'conversion' ? 'bg-primary/20' :
                            item.type === 'withdrawal' ? 'bg-destructive/20' : 'bg-blue-500/20'
                          }`}>
                            {getTypeIcon(item.type)}
                          </div>
                          <span className="text-sm font-medium capitalize">{item.type}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-foreground">
                        {item.description}
                      </td>
                      <td className={`px-6 py-4 text-sm font-bold text-right ${
                        item.type === 'withdrawal' ? 'text-foreground' :
                        item.amount > 0 ? 'text-primary' : 'text-muted-foreground'
                      }`}>
                        {item.amount > 0
                          ? item.type === 'withdrawal'
                            ? `-$${item.amount.toFixed(2)}`
                            : `+${formatPoints(item.amount)}`
                          : '-'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase ${
                          item.status === 'completed' || item.status === 'approved' ? 'bg-primary/10 text-primary' :
                          item.status === 'pending' || item.status === 'clicked' ? 'bg-yellow-500/10 text-yellow-500' :
                          'bg-destructive/10 text-destructive'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
