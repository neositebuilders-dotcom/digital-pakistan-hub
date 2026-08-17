import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowLeft, Store } from "lucide-react";
import { useNavigate } from "react-router";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex min-h-screen flex-col items-center justify-center px-4 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Store className="size-7" />
      </span>
      <p className="mt-6 text-6xl font-bold tracking-tight">404</p>
      <h1 className="mt-2 text-xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The page you're looking for doesn't exist or was moved. Let's get you back to the good stuff.
      </p>
      <Button className="mt-6 cursor-pointer" onClick={() => navigate("/")}>
        <ArrowLeft className="size-4" /> Back to home
      </Button>
    </motion.div>
  );
}
