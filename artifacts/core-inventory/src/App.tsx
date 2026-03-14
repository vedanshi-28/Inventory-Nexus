import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/auth-context";
import { ProtectedRoute } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";

import Login from "@/pages/auth/Login";
import Signup from "@/pages/auth/Signup";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import ResetPassword from "@/pages/auth/ResetPassword";
import Dashboard from "@/pages/dashboard/Dashboard";
import Products from "@/pages/products/Products";
import Receipts from "@/pages/operations/Receipts";
import Deliveries from "@/pages/operations/Deliveries";
import Transfers from "@/pages/operations/Transfers";
import Adjustments from "@/pages/operations/Adjustments";
import History from "@/pages/history/History";
import Categories from "@/pages/categories/Categories";
import Warehouses from "@/pages/warehouses/Warehouses";
import Profile from "@/pages/profile/Profile";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <Redirect to="/dashboard" />} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/products" component={() => <ProtectedRoute component={Products} />} />
      <Route path="/receipts" component={() => <ProtectedRoute component={Receipts} />} />
      <Route path="/deliveries" component={() => <ProtectedRoute component={Deliveries} />} />
      <Route path="/transfers" component={() => <ProtectedRoute component={Transfers} />} />
      <Route path="/adjustments" component={() => <ProtectedRoute component={Adjustments} />} />
      <Route path="/history" component={() => <ProtectedRoute component={History} />} />
      <Route path="/categories" component={() => <ProtectedRoute component={Categories} managerOnly />} />
      <Route path="/warehouses" component={() => <ProtectedRoute component={Warehouses} managerOnly />} />
      <Route path="/profile" component={() => <ProtectedRoute component={Profile} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
