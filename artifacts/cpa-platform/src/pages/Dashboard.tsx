import { AppLayout } from "@/components/layout/AppLayout";
import { useGetMyBalance, useGetMyActivity, useListOffers } from "@workspace/api-client-react";
import { Wallet, ArrowUpRight, ArrowDownRight, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { OfferCard } from "@/components/OfferCard";
import { Link } from "wouter";
import { motion, useAnimationControls } from "framer-motion";
import { formatPoints, formatPointsRaw, toPoints } from "@/lib/points";

export default function Dashboard() {
  const { data: balance, isLoading: balanceLoading, refetch: refetchBalance, isFetching: balanceFetching } = useGetMyBalance({ query: { refetchInterval: 30000 } });
  const { data: activity, isLoading: activityLoading } = useGetMyActivity({ limit: 5 });
  const { data: offers, isLoading: offersLoading } = useListOffers({ limit: 3 });
  const spinControls = useAnimationControls();

  const handleRefresh = async () => {
    spinControls.start({
      rotate: 360,
      transition: { duration: 0.6, ease: "easeInOut" },
    }).then(() => spinControls.set({ rotate: 0 }));
    await refetchBalance();
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-6 pb-10">

        {/* Balance Card — glass + animated */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative overflow-hidden rounded-3xl border border-white/10 p-6 shadow-2xl"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
          }}
        >
          {/* animated green glow orb */}
          <motion.div
            className="absolute -top-10 -right-10 w-72 h-72 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(34,197,94,0.18) 0%, transparent 70%)" }}
            animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* subtle grid lines */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.04]"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              <div className="flex items-center gap-2 mb-1">
                <p className="text-xs font-semibold text-primary uppercase tracking-wider">Points Balance</p>
                <motion.button
                  onClick={handleRefresh}
                  disabled={balanceFetching}
                  className="text-primary/60 hover:text-primary transition-colors disabled:opacity-40"
                  title="Refresh balance"
                  animate={spinControls}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </motion.button>
              </div>
              {balanceLoading ? (
                <div className="h-10 w-36 bg-white/10 rounded-lg animate-pulse" />
              ) : (
                <motion.p
                  key={balance?.balance}
                  className="text-4xl font-display font-extrabold tracking-tight"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                >
                  {formatPointsRaw(balance?.balance ?? 0)} <span className="text-2xl text-primary/80">pts</span>
                </motion.p>
              )}
            </motion.div>

            <motion.div
              className="flex gap-3"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <Link
                href="/withdrawals"
                className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm shadow-[0_0_15px_rgba(34,197,94,0.35)] hover:shadow-[0_0_25px_rgba(34,197,94,0.55)] hover:-translate-y-0.5 transition-all"
              >
                Cash Out
              </Link>
              <Link
                href="/offers"
                className="px-5 py-2.5 rounded-xl font-semibold text-sm border border-white/10 hover:border-white/20 hover:bg-white/5 hover:-translate-y-0.5 transition-all"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                Earn
              </Link>
            </motion.div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Featured Offers */}
          <div className="xl:col-span-2 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">Featured Offers</h2>
              <Link href="/offers" className="text-primary hover:underline font-medium text-sm">View All</Link>
            </div>

            {offersLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[1, 2].map(i => <div key={i} className="h-44 bg-card rounded-3xl animate-pulse border border-border" />)}
              </div>
            ) : offers?.items.length === 0 ? (
              <div className="text-center py-10 bg-card rounded-3xl border border-border">
                <p className="text-muted-foreground">No offers available right now.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {offers?.items.map(offer => (
                  <OfferCard key={offer.id} offer={offer} />
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-card rounded-3xl p-5 border border-border shadow-lg shadow-black/10">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-lg">Recent Activity</h3>
              <Link href="/activity" className="text-primary text-sm hover:underline">Full Log</Link>
            </div>

            {activityLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-12 bg-secondary rounded-xl animate-pulse" />)}
              </div>
            ) : activity?.items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No recent activity.</p>
            ) : (
              <div className="space-y-3">
                {activity?.items.map(item => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === 'conversion' ? 'bg-primary/20 text-primary' :
                      item.type === 'withdrawal' ? 'bg-destructive/20 text-destructive' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {item.type === 'conversion' ? <ArrowDownRight className="w-4 h-4" /> :
                       item.type === 'withdrawal' ? <ArrowUpRight className="w-4 h-4" /> :
                       <Wallet className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.description}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(item.createdAt), "MMM d, h:mm a")}</p>
                    </div>
                    <span className={`text-sm font-bold shrink-0 ${item.type === 'withdrawal' ? 'text-foreground' : 'text-primary'}`}>
                      {item.type === 'withdrawal'
                        ? `-$${item.amount.toFixed(2)}`
                        : `+${formatPoints(item.amount)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
