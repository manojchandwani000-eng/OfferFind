import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import BankOffers from "@/pages/bank-offers";
import NearbyOffers from "@/pages/nearby-offers";
import SavedOffers from "@/pages/saved-offers";
import Admin from "@/pages/admin";
import MerchantLogin from "@/pages/merchant-login";
import MerchantDashboard from "@/pages/merchant-dashboard";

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
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="max-w-md mx-auto bg-white min-h-screen relative">
          <Toaster />
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
