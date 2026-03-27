import { AppLayout } from "@/components/layout/AppLayout";
import { useListMyWithdrawals, useCreateWithdrawal, useGetMyBalance } from "@workspace/api-client-react";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Wallet, AlertCircle, CheckCircle2, Clock, XCircle, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { toPoints } from "@/lib/points";

const BASE = import.meta.env.BASE_URL;

type Method = "binance" | "cwallet" | "crypto_usdt_trc20" | "crypto_usdt_bep20" | "paypal" | "visa_gift_card";

type MethodConfig = {
  id: Method;
  name: string;
  label: string;
  placeholder: string;
  logo: ReactNode;
  min: number;
};

const VISA_PRESETS = [1, 5, 10, 15];

const METHODS: MethodConfig[] = [
  {
    id: "binance", name: "Binance", label: "Binance Pay ID / Email", placeholder: "Binance ID or email", min: 0.10,
    logo: <img src={`${BASE}logos/bitcoin.jpg`} alt="Binance" className="w-full h-full object-cover" />,
  },
  {
    id: "cwallet", name: "CWallet", label: "CWallet Address / ID", placeholder: "CWallet ID", min: 0.10,
    logo: <img src={`${BASE}logos/cwallet.png`} alt="CWallet" className="w-full h-full object-cover" />,
  },
  {
    id: "crypto_usdt_trc20", name: "USDT TRC20", label: "TRC20 Wallet Address", placeholder: "T...", min: 1.00,
    logo: (
      <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white leading-tight" style={{ background: "#26a17b" }}>
        USDT<br />TRC
      </div>
    ),
  },
  {
    id: "crypto_usdt_bep20", name: "USDT BEP20", label: "BEP20 Wallet Address", placeholder: "0x...", min: 5.00,
    logo: (
      <div className="w-full h-full flex items-center justify-center text-[9px] font-bold leading-tight" style={{ background: "#f0b90b", color: "#1a1a1a" }}>
        USDT<br />BEP
      </div>
    ),
  },
  {
    id: "paypal", name: "PayPal", label: "PayPal Email", placeholder: "name@example.com", min: 20.00,
    logo: <img src={`${BASE}logos/paypal.jpg`} alt="PayPal" className="w-full h-full object-cover" />,
  },
  {
    id: "visa_gift_card", name: "Visa Gift Card", label: "Delivery Email", placeholder: "name@example.com", min: 1.00,
    logo: <img src={`${BASE}logos/visa.jpg`} alt="Visa" className="w-full h-full object-contain p-1" />,
  },
];

// ── Smooth count-up animation hook ──────────────────────────────────────────
function useSlotBalance(target: number) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);
  const didRun = useRef(false);

  useEffect(() => {
    if (target <= 0) { setDisplay(0); return; }
    if (didRun.current) { setDisplay(target); return; }
    didRun.current = true;

    const DURATION = 900;

    const animate = (now: number) => {
      if (!startRef.current) startRef.current = now;
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / DURATION, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
      else setDisplay(target);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return display;
}

export default function Withdrawals() {
  const queryClient = useQueryClient();
  const { data: balanceData } = useGetMyBalance();
  const { data: withdrawals, isLoading } = useListMyWithdrawals();
  const createWithdrawal = useCreateWithdrawal();

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Method>("binance");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [visaPreset, setVisaPreset] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const availableBalance = balanceData?.balance ?? 0;
  const slotBalance = useSlotBalance(availableBalance);

  const handleRefreshBalance = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["/api/users/me/balance"] });
    setTimeout(() => setIsRefreshing(false), 700);
  };

  const currentMethod = METHODS.find(m => m.id === method)!;
  const minAmount = currentMethod.min;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = method === "visa_gift_card"
      ? (visaPreset ?? 0)
      : parseFloat(amount);

    if (isNaN(numAmount) || numAmount < minAmount) {
      setError(`Minimum withdrawal for ${currentMethod.name} is $${minAmount.toFixed(2)}`);
      return;
    }
    if (numAmount > availableBalance) {
      setError("Insufficient balance");
      return;
    }
    if (!address.trim()) {
      setError("Payment address is required");
      return;
    }

    try {
      await createWithdrawal.mutateAsync({ data: { amount: numAmount, method, address } });
      setAmount("");
      setAddress("");
      setVisaPreset(null);
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me/balance"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request withdrawal");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved": return <CheckCircle2 className="w-5 h-5 text-primary" />;
      case "rejected": return <XCircle className="w-5 h-5 text-destructive" />;
      default: return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusColors = (status: string) => {
    switch (status) {
      case "approved": return "bg-primary/10 text-primary border-primary/20";
      case "rejected": return "bg-destructive/10 text-destructive border-destructive/20";
      default: return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
    }
  };

  const canSubmit = !createWithdrawal.isPending && (
    method === "visa_gift_card"
      ? visaPreset !== null && availableBalance >= visaPreset
      : availableBalance >= minAmount
  );

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-8 pb-10">

        {/* Page header */}
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Cashout</h1>
          <p className="text-muted-foreground">Withdraw your earnings directly to your preferred payment method.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* ── Form Section ── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.05 }}
            className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            {/* Header row: title + balance badge */}
            <div className="flex items-center justify-between mb-8 gap-3 flex-wrap">
              <h2 className="text-xl font-bold font-display">Request Withdrawal</h2>

              {/* ── Casino-animated balance badge ── */}
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 22, delay: 0.15 }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-primary/30"
                style={{
                  background: "linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(16,185,129,0.05) 100%)",
                  boxShadow: "0 0 18px rgba(16,185,129,0.12)",
                }}
              >
                {/* Refresh button — left of wallet */}
                <motion.button
                  type="button"
                  onClick={handleRefreshBalance}
                  disabled={isRefreshing}
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.88 }}
                  className="w-6 h-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-primary transition-colors disabled:pointer-events-none"
                  title="Refresh balance"
                >
                  <motion.div
                    animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }}
                    transition={isRefreshing ? { duration: 0.7, ease: "linear", repeat: Infinity } : { duration: 0.3 }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </motion.div>
                </motion.button>

                <motion.div
                  animate={{ boxShadow: ["0 0 6px rgba(16,185,129,0.4)", "0 0 16px rgba(16,185,129,0.75)", "0 0 6px rgba(16,185,129,0.4)"] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Wallet className="w-4 h-4 text-primary shrink-0" />
                </motion.div>
                <span
                  className="font-black text-xl tabular-nums tracking-tight"
                  style={{ color: "#22c55e", textShadow: "0 0 16px rgba(34,197,94,0.5)" }}
                >
                  {Math.round(toPoints(slotBalance)).toLocaleString("en-US")} pts
                </span>
                <span className="text-xs font-semibold text-muted-foreground">available</span>
              </motion.div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3 text-destructive overflow-hidden"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-medium">{error}</span>
                  </motion.div>
                )}
                {createWithdrawal.isSuccess && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    className="p-4 bg-primary/10 border border-primary/20 rounded-xl flex items-center gap-3 text-primary overflow-hidden"
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-medium">Withdrawal requested! Pending admin approval.</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Method selector */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-foreground">Select Method</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {METHODS.map((m, i) => (
                    <motion.button
                      key={m.id}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.045, type: "spring", stiffness: 320, damping: 24 }}
                      whileHover={{ scale: 1.03, y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => { setMethod(m.id); setAddress(""); setAmount(""); setVisaPreset(null); }}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                        method === m.id
                          ? "bg-primary/10 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                          : "bg-background border-border text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      <span className="w-12 h-7 rounded-md bg-white flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
                        {m.logo}
                      </span>
                      <span className="leading-tight">
                        {m.name}
                        <span className="block text-[10px] opacity-60 font-normal">min ${m.min.toFixed(m.min < 1 ? 2 : 0)}</span>
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Amount — preset buttons for Visa, free input for others */}
              <AnimatePresence mode="wait">
                {method === "visa_gift_card" ? (
                  <motion.div
                    key="visa-presets"
                    initial={{ opacity: 0, y: 10, scale: 0.98, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, scale: 0.98, filter: "blur(4px)" }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="space-y-3"
                  >
                    <label className="text-sm font-semibold text-foreground">Select Amount</label>
                    <div className="grid grid-cols-4 gap-2">
                      {VISA_PRESETS.map(p => (
                        <motion.button
                          key={p}
                          type="button"
                          whileHover={{ scale: 1.06, y: -2 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => setVisaPreset(p)}
                          className={`py-3 rounded-xl border font-bold text-base transition-colors ${
                            visaPreset === p
                              ? "bg-primary/10 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                              : "bg-background border-border text-muted-foreground hover:bg-secondary"
                          }`}
                        >
                          ${p}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`amount-${method}`}
                    initial={{ opacity: 0, y: 10, scale: 0.98, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, scale: 0.98, filter: "blur(4px)" }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="space-y-3"
                  >
                    <label className="text-sm font-semibold text-foreground">
                      Amount <span className="text-xs font-normal text-muted-foreground">(min ${minAmount.toFixed(minAmount < 1 ? 2 : 0)})</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <span className="text-muted-foreground font-bold">$</span>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min={minAmount}
                        max={availableBalance}
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        className="w-full bg-background border-2 border-border rounded-xl py-3 pl-8 pr-16 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                        placeholder="0.00"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setAmount(availableBalance.toString())}
                        className="absolute inset-y-2 right-2 px-3 bg-secondary hover:bg-secondary/80 text-xs font-bold rounded-lg transition-colors"
                      >
                        MAX
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Address field — animates on method switch */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`address-${method}`}
                  initial={{ opacity: 0, y: 10, scale: 0.98, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, scale: 0.98, filter: "blur(4px)" }}
                  transition={{ type: "spring", stiffness: 380, damping: 28, delay: 0.04 }}
                  className="space-y-3"
                >
                  <label className="text-sm font-semibold text-foreground">
                    {currentMethod.label}
                  </label>
                  <input
                    type={method === "paypal" || method === "visa_gift_card" ? "email" : "text"}
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                    placeholder={currentMethod.placeholder}
                    required
                  />
                </motion.div>
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={!canSubmit}
                whileHover={canSubmit ? { scale: 1.02, y: -2 } : {}}
                whileTap={canSubmit ? { scale: 0.98 } : {}}
                className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-bold text-lg shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] disabled:opacity-70 disabled:cursor-not-allowed transition-all"
              >
                {createWithdrawal.isPending ? "Processing…" : "Request Cashout"}
              </motion.button>
            </form>
          </motion.div>

          {/* ── History Section ── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28, delay: 0.1 }}
            className="space-y-4"
          >
            <h2 className="text-xl font-bold font-display px-2">Recent Requests</h2>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 bg-card rounded-2xl animate-pulse border border-border" />
                ))}
              </div>
            ) : withdrawals?.items.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-8 text-center bg-card rounded-3xl border border-border"
              >
                <p className="text-muted-foreground">You haven't made any withdrawals yet.</p>
              </motion.div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {withdrawals?.items.map((w, i) => (
                    <motion.div
                      key={w.id}
                      initial={{ opacity: 0, x: 28, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -28, scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 320, damping: 26, delay: i * 0.055 }}
                      whileHover={{ scale: 1.02, y: -2, boxShadow: "0 8px 28px rgba(0,0,0,0.18)" }}
                      className="bg-card p-5 rounded-2xl border border-border flex items-center justify-between cursor-default"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                          {getStatusIcon(w.status)}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">
                            ${w.amount.toFixed(2)} via {w.method.replace("crypto_", "").replace(/_/g, " ").toUpperCase()}
                          </p>
                          <p className="text-xs text-muted-foreground">{format(new Date(w.createdAt), "MMM d, yyyy")}</p>
                        </div>
                      </div>
                      <motion.span
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.055 + 0.18, type: "spring", stiffness: 400 }}
                        className={`inline-flex px-2.5 py-1 rounded-md text-xs font-bold uppercase border ${getStatusColors(w.status)}`}
                      >
                        {w.status}
                      </motion.span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
