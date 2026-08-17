import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  CreditCard,
  LayoutDashboard,
  Megaphone,
  Package,
  Settings,
  Store,
  Tags,
  Users,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/store/Navbar";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: CreditCard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/coupons", label: "Coupons", icon: Megaphone },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const stats = useQuery(api.admin.dashboardStats);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="flex items-center gap-2.5 border-b px-5 py-4">
          <BrandMark />
          <div>
            <p className="text-sm font-bold leading-tight">Admin</p>
            <p className="text-[11px] text-muted-foreground">Store control panel</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )
              }
            >
              <item.icon className="size-4" /> {item.label}
              {item.to === "/admin/orders" && stats && stats.pendingCount > 0 && (
                <Badge className="ml-auto bg-red-500 px-1.5 py-0 text-[10px] text-white hover:bg-red-500">
                  {stats.pendingCount}
                </Badge>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t p-3">
          <Link
            to="/"
            className="mb-1 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Store className="size-4" /> View store
          </Link>
          <button
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" /> Sign out
          </button>
          <p className="mt-2 truncate px-3 text-[11px] text-muted-foreground">
            Signed in as {user?.email}
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-card px-4 py-3 lg:hidden">
          <Link to="/admin" className="flex items-center gap-2">
            <BrandMark />
            <span className="text-sm font-bold">Admin</span>
          </Link>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="cursor-pointer" asChild>
              <Link to="/">
                <ArrowLeft className="size-4" /> Store
              </Link>
            </Button>
            <Button variant="ghost" size="sm" className="cursor-pointer" onClick={handleSignOut}>
              <LogOut className="size-4" />
            </Button>
          </div>
        </header>

        {/* Mobile nav */}
        <nav className="sticky top-[57px] z-20 flex gap-1 overflow-x-auto border-b bg-card px-3 py-2 lg:hidden">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                )
              }
            >
              <item.icon className="size-3.5" /> {item.label}
              {item.to === "/admin/orders" && stats && stats.pendingCount > 0 && (
                <span className="rounded-full bg-red-500 px-1 text-[10px] text-white">{stats.pendingCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
