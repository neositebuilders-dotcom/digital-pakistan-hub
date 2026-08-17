import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Checking access…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <ShieldAlert className="size-8 text-muted-foreground/50" />
          <p className="text-base font-semibold">Admin access required</p>
          <p className="max-w-sm text-sm text-muted-foreground">Sign in to continue.</p>
          <Button className="cursor-pointer" asChild>
            <Link to="/auth?returnTo=%2Fadmin">Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
          <ShieldAlert className="size-8 text-muted-foreground/50" />
          <p className="text-base font-semibold">This area is for store owners only</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            You're signed in as a customer. If you own this store, make sure you're using the account that
            was set up as admin.
          </p>
          <Button variant="outline" className="cursor-pointer" asChild>
            <Link to="/dashboard">Back to my account</Link>
          </Button>
        </div>
      </div>
    );
  }

  return children;
}
