import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Catalog from "@/pages/catalog";
import ProductDetail from "@/pages/product-detail";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Checkout from "@/pages/checkout";
import Admin from "@/pages/admin";
import EmailVerified from "@/pages/email-verified";
import VerifyRequired from "@/pages/verify-required";
import CheckoutSuccess from "@/pages/checkout-success-simple";
import CheckoutCancel from "@/pages/checkout-cancel";
import AccountProduct from "@/pages/account-product";
import AccountProductPremium from "@/pages/account-product-premium";

import AuthGuard from "@/components/auth-guard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/catalog" component={Catalog} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/dashboard">
        <AuthGuard>
          <Dashboard />
        </AuthGuard>
      </Route>
      <Route path="/checkout/success" component={CheckoutSuccess} />
      <Route path="/checkout/cancel" component={CheckoutCancel} />
      <Route path="/checkout/:productId">
        <AuthGuard>
          <Checkout />
        </AuthGuard>
      </Route>
      <Route path="/admin">
        <AuthGuard requireAdmin>
          <Admin />
        </AuthGuard>
      </Route>
      <Route path="/auth/verified" component={EmailVerified} />
      <Route path="/auth/verify-required" component={VerifyRequired} />
      <Route path="/account/product/:id">
        <AuthGuard>
          <AccountProductPremium />
        </AuthGuard>
      </Route>
      <Route path="/product/:slug" component={ProductDetail} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
