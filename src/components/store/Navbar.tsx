import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart";
import { useStore } from "@/lib/store-context";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Shield, ShoppingCart, Store as StoreIcon } from "lucide-react";
import { Link, useNavigate } from "react-router";

export function BrandMark({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground ${
        size === "lg" ? "size-10" : "size-8"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" className={size === "lg" ? "size-5" : "size-4"}>
        <path
          d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6l7-3z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Navbar() {
  const { isAuthenticated, isLoading, user, signOut } = useAuth();
  const { count } = useCart();
  const { siteName, categories } = useStore();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  const navLinks = (
    <>
      <Link to="/store" className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
        All products
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
            Categories <ChevronDown className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[70vh] w-64 overflow-y-auto">
          {categories?.map((c) => (
            <DropdownMenuItem key={c._id} className="cursor-pointer" onClick={() => navigate(`/store?category=${c.slug}`)}>
              <span className="flex w-full items-center justify-between">
                <span>{c.name}</span>
                {c.productCount > 0 && <span className="text-xs text-muted-foreground">{c.productCount}</span>}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Link to="/#how-it-works" className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
        How it works
      </Link>
      <Link to="/store?sort=discount" className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
        Deals
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark />
            <span className="text-[15px] font-bold tracking-tight">{siteName}</span>
          </Link>
        </div>

        <nav className="hidden items-center gap-1 lg:flex">{navLinks}</nav>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            className="relative cursor-pointer"
            aria-label="Cart"
            onClick={() => navigate("/cart")}
          >
            <ShoppingCart className="size-5" />
            {count > 0 && (
              <Badge className="absolute -right-1 -top-1 size-4 min-w-4 justify-center rounded-full bg-primary px-0.5 text-[10px] leading-none">
                {count}
              </Badge>
            )}
          </Button>

          {!isLoading &&
            (isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="cursor-pointer rounded-full outline-none">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                        {(user?.name ?? user?.email ?? "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="truncate">{user?.name ?? user?.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/dashboard")}>
                    <LayoutDashboard className="mr-2 size-4" /> My account
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/admin")}>
                      <Shield className="mr-2 size-4" /> Admin panel
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="cursor-pointer text-destructive" onClick={handleSignOut}>
                    <LogOut className="mr-2 size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button className="cursor-pointer" size="sm" onClick={() => navigate("/auth")}>
                Sign in
              </Button>
            ))}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="cursor-pointer lg:hidden" aria-label="Menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <BrandMark />
                  {siteName}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-4 flex flex-col gap-1">
                <Link to="/store" className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                  <StoreIcon className="size-4" /> All products
                </Link>
                {categories?.map((c) => (
                  <Link
                    key={c._id}
                    to={`/store?category=${c.slug}`}
                    className="flex items-center justify-between rounded-md px-3 py-2.5 pl-8 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {c.name}
                    {c.productCount > 0 && <span className="text-xs">{c.productCount}</span>}
                  </Link>
                ))}
                <Link to="/#how-it-works" className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                  How it works
                </Link>
                <Link to="/store?sort=discount" className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                  Deals
                </Link>
                {isAuthenticated && (
                  <Link to="/dashboard" className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                    My account
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                    Admin panel
                  </Link>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
