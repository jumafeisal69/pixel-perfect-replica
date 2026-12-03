import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Truck,
  Wallet,
  BarChart3,
  CreditCard,
  LifeBuoy,
  LogOut,
  Menu,
} from "lucide-react";
import { useState } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/lib/business-context";
import { supabase } from "@/integrations/supabase/client";
const nav = [
  { path: "/app/dashboard", name: "Overview", icon: LayoutDashboard },
  { path: "/app/products", name: "Products", icon: Package },
  { path: "/app/inventory", name: "Inventory", icon: Package },
  { path: "/app/pos", name: "Point of sale", icon: ShoppingCart },
  { path: "/app/sales", name: "Sales", icon: BarChart3 },
  { path: "/app/customers", name: "Customers", icon: Users },
  { path: "/app/suppliers", name: "Suppliers", icon: Truck },
  { path: "/app/purchases", name: "Purchases", icon: Truck },
  { path: "/app/finance", name: "Finance", icon: Wallet },
  { path: "/app/team", name: "Team & branches", icon: Building2 },
  { path: "/app/reports", name: "Reports", icon: BarChart3 },
  { path: "/app/subscription", name: "Subscription", icon: CreditCard },
  { path: "/app/support", name: "Support", icon: LifeBuoy },
  { path: "/app/notifications", name: "Notifications", icon: LifeBuoy },
  { path: "/app/settings", name: "Settings", icon: Building2 },
] as const;
export function WorkspaceShell() {
  const { business, loading, role, hasAccess, workspace, setBusinessId } = useBusiness();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  if (loading) return <div className="p-12 text-muted-foreground">Loading your workspace…</div>;
  if (!business)
    return (
      <div className="mx-auto max-w-xl px-6 py-24">
        <Brand />
        <h1 className="mt-10 text-3xl font-bold">Welcome to BiasharaPro</h1>
        <p className="mt-4 text-muted-foreground">Register your business to begin.</p>
        <Button asChild className="mt-7">
          <Link to="/onboarding">Set up business</Link>
        </Button>
      </div>
    );
  return (
    <div className="min-h-screen bg-canvas">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-60 overflow-y-auto bg-sidebar px-4 py-7 text-sidebar-foreground ${open ? "block" : "hidden"} lg:block`}
      >
        <Brand inverse />
        <div className="mt-7 border-y border-sidebar-border py-4">
          <select
            aria-label="Select business"
            value={business.id}
            onChange={(e) => setBusinessId(e.target.value)}
            className="w-full rounded-md bg-sidebar-accent p-2 text-sm font-bold text-sidebar-foreground"
          >
            {workspace?.businesses.map((b) => (
              <option value={b.id} key={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs capitalize text-sidebar-foreground/60">
            {role?.role} · {business.currency}
          </p>
        </div>
        <nav className="mt-4 space-y-1">
          {nav.map(({ path, name, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-accent text-highlight font-bold" }}
            >
              <Icon className="size-4" />
              {name}
            </Link>
          ))}
          {workspace?.roles.some((r) => r.role === "super_admin") && (
            <Link to="/admin" className="block px-3 py-2 text-sm text-highlight">
              Platform admin
            </Link>
          )}
        </nav>
        <Button
          variant="ghost"
          className="mt-6 w-full justify-start text-sidebar-foreground"
          onClick={logout}
        >
          <LogOut />
          Sign out
        </Button>
      </aside>
      <div className="lg:pl-60">
        <header className="no-print flex h-18 items-center justify-between border-b bg-card px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open menu"
              onClick={() => setOpen(!open)}
            >
              <Menu />
            </Button>
            <span className="text-sm font-semibold">{business.name}</span>
          </div>
          <Link to="/onboarding" className="text-xs font-semibold text-primary">
            Add business
          </Link>
        </header>
        {!hasAccess && (
          <div className="no-print flex flex-wrap justify-between gap-3 bg-warning px-6 py-4 text-sm text-warning-foreground">
            <span>
              Your subscription has expired or your business is suspended. Your records are
              preserved.
            </span>
            <Link to="/app/subscription" className="font-bold underline">
              Renew subscription
            </Link>
          </div>
        )}
        <main className="mx-auto max-w-7xl p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
