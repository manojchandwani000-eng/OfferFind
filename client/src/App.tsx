import { Switch, Route } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { Header } from "@/components/Header";
import BottomNav from "@/components/BottomNav";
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
        <div className="min-h-screen bg-gray-50">
          <Header />
          <Router />
          <BottomNav />
          <Toaster />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
