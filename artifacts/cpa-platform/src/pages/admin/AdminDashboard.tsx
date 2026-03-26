import { AppLayout } from "@/components/layout/AppLayout";
import { useAdminGetStats, useAdminGetAnalytics } from "@workspace/api-client-react";
import { Users, Briefcase, Activity, DollarSign, AlertOctagon, ListOrdered, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area } from 'recharts';

function TrendBadge({ value }: { value: number }) {
  if (value > 0)  return <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-400"><TrendingUp className="w-3 h-3" />+{value}%</span>;
  if (value < 0)  return <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-red-400"><TrendingDown className="w-3 h-3" />{value}%</span>;
  return <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-muted-foreground"><Minus className="w-3 h-3" />0%</span>;
}

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useAdminGetStats();
  const { data: analytics, isLoading: analyticsLoading } = useAdminGetAnalytics({ period: "30d" });

  const dailyStats = analytics?.dailyStats ?? [];
  const last2 = dailyStats.slice(-2);
  const revenueToday  = last2[1]?.revenue ?? 0;
  const revenueYest   = last2[0]?.revenue ?? 0;
  const convToday     = last2[1]?.conversions ?? 0;
  const convYest      = last2[0]?.conversions ?? 0;
  const revTrend  = revenueYest > 0 ? Math.round(((revenueToday - revenueYest) / revenueYest) * 100) : 0;
  const convTrend = convYest > 0    ? Math.round(((convToday - convYest) / convYest) * 100) : 0;

  const statCards = [
    {
      label: "Total Revenue", value: `$${stats?.totalRevenue.toFixed(2) || '0.00'}`,
      icon: DollarSign, color: "text-emerald-400", bg: "bg-emerald-500/10",
      border: "border-emerald-500/20", trend: revTrend, sub: `$${revenueToday.toFixed(2)} today`,
    },
    {
      label: "Total Users", value: stats?.totalUsers || 0,
      icon: Users, color: "text-blue-400", bg: "bg-blue-500/10",
      border: "border-blue-500/20", trend: null, sub: "registered accounts",
    },
    {
      label: "Conversions", value: stats?.totalConversions || 0,
      icon: Activity, color: "text-purple-400", bg: "bg-purple-500/10",
      border: "border-purple-500/20", trend: convTrend, sub: `${convToday} today`,
    },
    {
      label: "Active Offers", value: stats?.totalOffers || 0,
      icon: Briefcase, color: "text-indigo-400", bg: "bg-indigo-500/10",
      border: "border-indigo-500/20", trend: null, sub: "live on platform",
    },
    {
      label: "Pending Withdrawals", value: stats?.pendingWithdrawals || 0,
      icon: ListOrdered, color: "text-yellow-400", bg: "bg-yellow-500/10",
      border: (stats?.pendingWithdrawals ?? 0) > 0 ? "border-yellow-500/40" : "border-yellow-500/20",
      trend: null, sub: "awaiting approval",
    },
    {
      label: "Fraud Alerts", value: stats?.fraudAlerts || 0,
      icon: AlertOctagon, color: "text-red-400", bg: "bg-red-500/10",
      border: (stats?.fraudAlerts ?? 0) > 0 ? "border-red-500/40" : "border-red-500/20",
      trend: null, sub: "needs review",
    },
  ];

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Admin Overview</h1>
          <p className="text-muted-foreground">Platform statistics and revenue analytics.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {statsLoading ? (
            Array(6).fill(0).map((_, i) => <div key={i} className="h-32 bg-card rounded-2xl animate-pulse border border-border" />)
          ) : (
            statCards.map((stat, i) => (
              <div key={i} className={`bg-card rounded-2xl p-5 border shadow-lg shadow-black/10 flex items-start gap-4 ${stat.border}`}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${stat.bg}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-muted-foreground mb-0.5 uppercase tracking-wide">{stat.label}</p>
                  <p className="text-2xl font-bold font-display text-foreground">{stat.value}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">{stat.sub}</span>
                    {stat.trend !== null && <TrendBadge value={stat.trend} />}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-card rounded-3xl border border-border p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-display font-bold">Revenue (30 Days)</h3>
              {!analyticsLoading && revTrend !== 0 && <TrendBadge value={revTrend} />}
            </div>
            <div className="h-[280px] w-full">
              {analyticsLoading ? (
                <div className="w-full h-full bg-secondary/50 rounded-xl animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyStats}>
                    <defs>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `$${v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.75rem' }}
                      itemStyle={{ color: 'hsl(var(--primary))' }}
                      formatter={(v: number) => [`$${v.toFixed(2)}`, "Revenue"]}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#revenueGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-card rounded-3xl border border-border p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-display font-bold">Conversions (30 Days)</h3>
              {!analyticsLoading && convTrend !== 0 && <TrendBadge value={convTrend} />}
            </div>
            <div className="h-[280px] w-full">
              {analyticsLoading ? (
                <div className="w-full h-full bg-secondary/50 rounded-xl animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.75rem' }}
                      itemStyle={{ color: 'hsl(var(--accent))' }}
                    />
                    <Bar dataKey="conversions" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
