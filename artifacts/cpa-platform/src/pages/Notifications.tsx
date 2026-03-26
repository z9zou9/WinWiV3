import { AppLayout } from "@/components/layout/AppLayout";
import { useListMyNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Bell, Check, CheckCircle2, Info, AlertTriangle, AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useListMyNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const handleMarkAll = async () => {
    await markAllRead.mutateAsync();
    queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
  };

  const handleMarkOne = async (id: number) => {
    await markRead.mutateAsync({ notificationId: id });
    queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'success': return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'error': return <AlertCircle className="w-5 h-5 text-red-400" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-8 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold mb-2">Notifications</h1>
            <p className="text-muted-foreground">Stay updated on your offers and cashouts.</p>
          </div>
          {data?.unreadCount ? (
            <button 
              onClick={handleMarkAll}
              disabled={markAllRead.isPending}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-secondary text-foreground hover:bg-secondary/80 rounded-lg transition-colors border border-border"
            >
              <Check className="w-4 h-4" /> Mark all as read
            </button>
          ) : null}
        </div>

        <div className="bg-card rounded-3xl border border-border shadow-xl overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1,2,3].map(i => <div key={i} className="h-24 bg-secondary rounded-2xl animate-pulse" />)}
            </div>
          ) : data?.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <Bell className="w-16 h-16 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-bold font-display mb-2">All caught up!</h3>
              <p className="text-muted-foreground">You don't have any notifications.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.items.map(notif => (
                <div 
                  key={notif.id} 
                  className={`p-6 flex gap-4 transition-colors hover:bg-secondary/30 ${!notif.isRead ? 'bg-primary/5' : ''}`}
                >
                  <div className="shrink-0 mt-1">{getIcon(notif.type)}</div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`font-bold ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {notif.title}
                      </h4>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {format(new Date(notif.createdAt), "MMM d, h:mm a")}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {notif.message}
                    </p>
                    {!notif.isRead && (
                      <button 
                        onClick={() => handleMarkOne(notif.id)}
                        className="mt-3 text-xs font-semibold text-primary hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
