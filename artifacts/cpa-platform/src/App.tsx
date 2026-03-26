import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import NotFound from "@/pages/not-found";
import { ErrorBoundary } from "@/components/ErrorBoundary";

import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import Offers from "./pages/Offers";
import Activity from "./pages/Activity";
import Withdrawals from "./pages/Withdrawals";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOffers from "./pages/admin/AdminOffers";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminFraud from "./pages/admin/AdminFraud";
import AdminConversions from "./pages/admin/AdminConversions";
import AdminTraffic from "./pages/admin/AdminTraffic";
import AdminLogs from "./pages/admin/AdminLogs";
import AdminMessages from "./pages/admin/AdminMessages";
import AdminOfferwallRates from "./pages/admin/AdminOfferwallRates";
import AdminNetworks from "./pages/admin/AdminNetworks";
import AdminSendPoints from "./pages/admin/AdminSendPoints";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/offers" component={Offers} />
      <Route path="/activity" component={Activity} />
      <Route path="/withdrawals" component={Withdrawals} />
      <Route path="/profile" component={Profile} />
      <Route path="/notifications" component={Notifications} />

      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/offers" component={AdminOffers} />
      <Route path="/admin/withdrawals" component={AdminWithdrawals} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/fraud" component={AdminFraud} />
      <Route path="/admin/conversions" component={AdminConversions} />
      <Route path="/admin/traffic" component={AdminTraffic} />
      <Route path="/admin/logs" component={AdminLogs} />
      <Route path="/admin/messages" component={AdminMessages} />
      <Route path="/admin/offerwall-rates" component={AdminOfferwallRates} />
      <Route path="/admin/networks" component={AdminNetworks} />
      <Route path="/admin/send-points" component={AdminSendPoints} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
