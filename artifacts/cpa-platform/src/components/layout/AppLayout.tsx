import { ReactNode, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { useAuth } from "@workspace/replit-auth-web";
import { AuthModal } from "../AuthModal";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "wouter";
import { PaymentBgAnimation } from "../PaymentBgAnimation";
import { OnboardingTour } from "../OnboardingTour";
import { useOnboarding } from "@/hooks/useOnboarding";
import { OfferwallProvider } from "@/contexts/OfferwallContext";
import { WinWiAI } from "../WinWiAI";

interface AppLayoutProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function AppLayout({ children, requireAdmin = false }: AppLayoutProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [location] = useLocation();
  const { step, next, skip } = useOnboarding();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6">
        {showAuth && <AuthModal onClose={() => setShowAuth(false)} defaultTab="login" />}
        <h1 className="text-4xl font-display font-bold mb-4">Sign In Required</h1>
        <p className="text-muted-foreground mb-8">Please log in to access this page.</p>
        <button
          onClick={() => setShowAuth(true)}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:-translate-y-0.5 transition-all"
        >
          Log In
        </button>
      </div>
    );
  }

  if (requireAdmin && !user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6">
        <h1 className="text-4xl font-display font-bold mb-4">Access Denied</h1>
        <p className="text-muted-foreground mb-8">You do not have permission to view the admin panel.</p>
        <button onClick={() => window.location.href = "/dashboard"} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium">
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <OfferwallProvider>
      <div className="min-h-screen bg-background relative">
        <PaymentBgAnimation />
        <Sidebar />
        <Header />
        <main className="relative z-10 lg:ml-64 p-4 sm:p-6 lg:p-8 pb-28 lg:pb-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
        <BottomNav onboardingSection={
          step === 1 ? "earn" : step === 2 ? "cashout" : step === 3 ? "profile" : undefined
        } />
        <OnboardingTour step={step} name={user?.firstName} onNext={next} onSkip={skip} />
        <WinWiAI hideButton={step !== null} />
      </div>
    </OfferwallProvider>
  );
}
