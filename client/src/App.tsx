import { Switch, Route } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useNotifications } from "@/hooks/use-notifications";
import { notificationService } from "@/services/notification-service";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import BankOffers from "@/pages/bank-offers";
import NearbyOffers from "@/pages/nearby-offers";
import SavedOffers from "@/pages/saved-offers";
import Admin from "@/pages/admin";
import MerchantLogin from "@/pages/merchant-login";
import MerchantDashboard from "@/pages/merchant-dashboard";
import CardManagement from "@/pages/card-management";
import Login from "@/pages/login";
import Signup from "@/pages/signup";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/bank-offers" component={BankOffers} />
      <Route path="/nearby" component={NearbyOffers} />
      <Route path="/saved" component={SavedOffers} />
      <Route path="/admin" component={Admin} />
      <Route path="/login" component={MerchantLogin} />
      <Route path="/merchant-dashboard" component={MerchantDashboard} />
      <Route path="/cards" component={CardManagement} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <NotificationProvider>
          <div className="max-w-md mx-auto bg-white min-h-screen relative">
            <Toaster />
            <Router />
          </div>
        </NotificationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { showNotification } = useNotifications();

  useEffect(() => {
    // Initialize notification service
    notificationService.initialize(showNotification);

    // Start periodic offer checks for demo
    notificationService.startPeriodicOfferChecks();

    // Show welcome notification after a short delay
    const welcomeTimer = setTimeout(() => {
      showNotification({
        title: '🎉 Welcome to BADAoffer!',
        message: 'Enable location access and notifications to get real-time alerts for nearby offers',
        type: 'new_offer',
      });
    }, 2000);

    return () => {
      clearTimeout(welcomeTimer);
    };
  }, [showNotification]);

  return <>{children}</>;
}

export default App;
