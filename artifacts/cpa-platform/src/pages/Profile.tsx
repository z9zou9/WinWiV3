import { AppLayout } from "@/components/layout/AppLayout";
import { useGetMyProfile, useUpdateMyProfile, useGetMyActivity } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { ShieldCheck, ShieldAlert, CheckCircle2, LogOut, Clock, Trophy, ArrowDownRight, Wallet, KeyRound, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { formatPoints } from "@/lib/points";

const API_BASE = `${import.meta.env.BASE_URL}api`.replace(/\/+/g, "/").replace(/^\//, "/");

export default function Profile() {
  const { data: profile, isLoading } = useGetMyProfile();
  const { data: activity, isLoading: activityLoading } = useGetMyActivity({ limit: 20 });
  const updateProfile = useUpdateMyProfile();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess(false);
    if (newPassword !== confirmPassword) { setPwError("Passwords don't match"); return; }
    if (newPassword.length < 6) { setPwError("Password must be at least 6 characters"); return; }
    setPwLoading(true);
    try {
      const res = await fetch(`/${API_BASE}/users/me/password`.replace(/\/+/g, "/"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { setPwError(data.error || "Failed to change password"); }
      else { setPwSuccess(true); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); }
    } catch { setPwError("Something went wrong. Try again."); }
    finally { setPwLoading(false); }
  };

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName || "");
      setLastName(profile.lastName || "");
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile.mutateAsync({ data: { firstName, lastName } });
    queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
  };

  const conversions = activity?.items.filter(i => i.type === "conversion") ?? [];

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-8 pb-10">
        <div>
          <h1 className="text-4xl font-display font-bold mb-2">Account Profile</h1>
          <p className="text-muted-foreground">Manage your personal information and account standing.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Personal Details Form */}
          <div className="md:col-span-2 bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xl">
            <h2 className="text-xl font-display font-bold mb-6">Personal Details</h2>
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Email Address (Read-only)</label>
                <input
                  type="email"
                  value={profile?.email || ""}
                  disabled
                  className="w-full bg-secondary border-2 border-border/50 rounded-xl py-3 px-4 text-muted-foreground cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  />
                </div>
              </div>
              <div className="pt-4 border-t border-border mt-6">
                <button
                  type="submit"
                  disabled={updateProfile.isPending || isLoading}
                  className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold flex items-center gap-2 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all"
                >
                  {updateProfile.isPending ? "Saving..." : <><CheckCircle2 className="w-5 h-5" /> Save Changes</>}
                </button>
              </div>
            </form>
          </div>

          {/* Right column */}
          <div className="space-y-5">
            {/* Account Status */}
            <div className="bg-card rounded-3xl border border-border p-5 shadow-xl">
              <h3 className="font-display font-bold text-base mb-4">Account Status</h3>
              {isLoading ? (
                <div className="h-14 bg-secondary animate-pulse rounded-xl" />
              ) : (
                <div className={`p-4 rounded-xl flex items-start gap-3 border ${
                  profile?.status === 'active' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                  profile?.status === 'warned' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' :
                  'bg-red-500/10 border-red-500/20 text-red-400'
                }`}>
                  {profile?.status === 'active' ? <ShieldCheck className="w-5 h-5 shrink-0" /> : <ShieldAlert className="w-5 h-5 shrink-0" />}
                  <div>
                    <p className="font-bold uppercase tracking-wider text-sm">{profile?.status}</p>
                    <p className="text-xs opacity-80 mt-0.5">
                      {profile?.status === 'active' ? 'Account in good standing.' : 'Account has restrictions.'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Trust Score */}
            <div className="bg-card rounded-3xl border border-border p-5 shadow-xl">
              <h3 className="font-display font-bold text-base mb-3">Trust Score</h3>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-3xl font-display font-black">{profile?.riskScore || 0}</span>
                <span className="text-muted-foreground pb-0.5 text-sm">/ 100</span>
              </div>
              <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    (profile?.riskScore || 0) < 30 ? 'bg-emerald-500' :
                    (profile?.riskScore || 0) < 70 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, 100 - (profile?.riskScore || 0)))}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">Higher scores may delay withdrawals.</p>
            </div>

            {/* Logout */}
            <div className="bg-card rounded-3xl border border-border p-5 shadow-xl">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition-all font-medium text-sm"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            </div>
          </div>
        </div>

        {/* ── Change Password ── */}
        <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-xl bg-violet-500/10 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg">Change Password</h2>
              <p className="text-xs text-muted-foreground">Update your login password</p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            {/* Current password */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 pr-12 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  required
                />
                <button type="button" onClick={() => setShowCurrent(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New password */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">New Password</label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 pr-12 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  required
                />
                <button type="button" onClick={() => setShowNew(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm new password */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full bg-background border-2 border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                required
              />
            </div>

            {pwError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Password changed successfully!
              </div>
            )}

            <button
              type="submit"
              disabled={pwLoading}
              className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold flex items-center gap-2 transition-all hover:shadow-[0_0_15px_rgba(139,92,246,0.4)] disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {pwLoading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        {/* ── Offers Activity Section ── */}
        <div className="bg-card rounded-3xl border border-border p-6 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg">My Offers Activity</h2>
              <p className="text-xs text-muted-foreground">Your pending and approved offer completions</p>
            </div>
          </div>

          {activityLoading ? (
            <div className="space-y-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-14 bg-secondary rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : conversions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                <Wallet className="w-7 h-7 text-muted-foreground opacity-50" />
              </div>
              <p className="font-semibold text-foreground mb-1">No offers completed yet</p>
              <p className="text-sm text-muted-foreground">Complete offers to see your earnings history here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversions.map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-secondary/50 border border-border/50 hover:bg-secondary transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                    <ArrowDownRight className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.description}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(item.createdAt), "MMM d, yyyy · h:mm a")}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-sm font-bold text-primary">+{formatPoints(item.amount)}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-semibold uppercase tracking-wide">
                      Approved
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Summary stats */}
          {conversions.length > 0 && (
            <div className="mt-5 pt-5 border-t border-border grid grid-cols-2 gap-4">
              <div className="bg-secondary/50 rounded-2xl p-4 border border-border/50">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-yellow-500" />
                  <p className="text-xs text-muted-foreground font-medium">Pending</p>
                </div>
                <p className="text-xl font-display font-bold">0 pts</p>
              </div>
              <div className="bg-secondary/50 rounded-2xl p-4 border border-border/50">
                <div className="flex items-center gap-2 mb-1">
                  <Trophy className="w-4 h-4 text-primary" />
                  <p className="text-xs text-muted-foreground font-medium">Total Earned</p>
                </div>
                <p className="text-xl font-display font-bold text-primary">
                  {formatPoints(conversions.reduce((s, i) => s + i.amount, 0))}
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </AppLayout>
  );
}
