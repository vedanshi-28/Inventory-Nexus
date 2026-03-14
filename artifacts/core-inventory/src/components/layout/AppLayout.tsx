import { ReactNode, useState } from "react";
import { Link, useLocation, Redirect } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, Package, Tags, Warehouse, 
  ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft, 
  Settings2, History, UserCircle, LogOut, Menu, X 
} from "lucide-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  
  const isManager = user?.role === "manager";

  const navigation = [
    { section: "Main", items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, show: true },
      { name: "Products", href: "/products", icon: Package, show: true },
    ]},
    { section: "Operations", items: [
      { name: "Receipts", href: "/receipts", icon: ArrowDownToLine, show: true },
      { name: "Deliveries", href: "/deliveries", icon: ArrowUpFromLine, show: true },
      { name: "Transfers", href: "/transfers", icon: ArrowRightLeft, show: true },
      { name: "Adjustments", href: "/adjustments", icon: Settings2, show: true },
    ]},
    { section: "Reports", items: [
      { name: "Move History", href: "/history", icon: History, show: true },
    ]},
    { section: "Settings", items: [
      { name: "Categories", href: "/categories", icon: Tags, show: isManager },
      { name: "Warehouses", href: "/warehouses", icon: Warehouse, show: isManager },
    ]},
  ];

  const NavContent = () => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-display font-bold">
          CI
        </div>
        <span className="font-display text-xl font-bold tracking-tight text-white">CoreInventory</span>
      </div>
      
      <div className="flex-1 px-4 py-2 space-y-6 overflow-y-auto scrollbar-hide">
        {navigation.map((group, idx) => {
          const visibleItems = group.items.filter(item => item.show);
          if (visibleItems.length === 0) return null;
          
          return (
            <div key={idx}>
              <h3 className="px-3 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2">
                {group.section}
              </h3>
              <div className="space-y-1">
                {visibleItems.map(item => {
                  const isActive = location === item.href;
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setIsMobileOpen(false)}>
                      <div className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer",
                        isActive 
                          ? "bg-sidebar-active text-white shadow-md shadow-primary/20" 
                          : "text-sidebar-foreground/80 hover:bg-sidebar-hover hover:text-white"
                      )}>
                        <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-sidebar-foreground/60")} />
                        {item.name}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="p-4 border-t border-white/10">
        <div className="space-y-1">
          <Link href="/profile" onClick={() => setIsMobileOpen(false)}>
            <div className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer",
              location === "/profile" ? "bg-sidebar-active text-white" : "text-sidebar-foreground/80 hover:bg-sidebar-hover hover:text-white"
            )}>
              <UserCircle className="w-5 h-5" />
              Profile
            </div>
          </Link>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row w-full overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-display font-bold">CI</div>
          <span className="font-display font-bold">CoreInventory</span>
        </div>
        <button onClick={() => setIsMobileOpen(!isMobileOpen)} className="p-2 -mr-2">
          {isMobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar - Desktop */}
      <div className="hidden md:block w-72 h-screen flex-shrink-0 z-20">
        <NavContent />
      </div>

      {/* Sidebar - Mobile Overlay */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileOpen(false)}>
          <div className="w-64 h-full" onClick={e => e.stopPropagation()}>
            <NavContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Topbar */}
        <header className="hidden md:flex h-16 bg-white border-b px-8 items-center justify-between shrink-0">
          <div className="flex-1" />
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-600">
              Welcome, <span className="text-slate-900">{user?.name || user?.email}</span>
            </span>
            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
              {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export function ProtectedRoute({ component: Component, managerOnly = false }: { component: any, managerOnly?: boolean }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (managerOnly && user.role !== "manager") {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-muted-foreground">You don't have permission to view this page.</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}
