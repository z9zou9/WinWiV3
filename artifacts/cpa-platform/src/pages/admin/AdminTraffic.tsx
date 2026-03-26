import { AppLayout } from "@/components/layout/AppLayout";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import { MousePointerClick, Play, CheckCircle2, Clock, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useAdminGetTraffic } from "@workspace/api-client-react";

const PERIODS = [
  { label: "7 Days", value: "7d", days: 7 },
  { label: "30 Days", value: "30d", days: 30 },
  { label: "90 Days", value: "90d", days: 90 },
];

export default function AdminTraffic() {
  const [period, setPeriod] = useState("30d");
  const currentPeriod = PERIODS.find((p) => p.value === period)!;

  const { data, isLoading } = useAdminGetTraffic({ days: currentPeriod.days });

  const dailyStats = data?.daily ?? [];

  const stats = [
    { label: "Total Clicks", value: data?.totalClicks ?? 0, icon: MousePointerClick, color: "text-blue-400" },
    { label: "Started", value: data?.totalStarted ?? 0, icon: Play, color: "text-yellow-500" },
    { label: "Completed", value: data?.totalCompleted ?? 0, icon: CheckCircle2, color: "text-primary" },
    { label: "Pending", value: data?.totalPending ?? 0, icon: Clock, color: "text-orange-400" },
    { label: "Conv. Rate", value: `${data?.conversionRate ?? 0}%`, icon: TrendingUp, color: "text-primary" },
  ];

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold mb-2">Traffic Analytics</h1>
            <p className="text-muted-foreground">Click-through and conversion funnel data.</p>
          </div>
          <div className="flex gap-2">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  period === p.value
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <div className="text-2xl font-bold font-display">{isLoading ? "—" : stat.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-6">Daily Click Funnel</h2>
          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">Loading chart...</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={dailyStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "#1a2332", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px" }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Legend />
                <Area type="monotone" dataKey="clicks" stroke="#3b82f6" fill="#3b82f620" strokeWidth={2} name="Clicks" />
                <Area type="monotone" dataKey="started" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={2} name="Started" />
                <Area type="monotone" dataKey="completed" stroke="#10b981" fill="#10b98120" strokeWidth={2} name="Completed" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-lg font-semibold mb-6">Daily Pending vs Completed</h2>
          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">Loading chart...</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dailyStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "#1a2332", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px" }}
                />
                <Bar dataKey="completed" fill="#10b981" radius={[4, 4, 0, 0]} name="Completed" />
                <Bar dataKey="pending" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
