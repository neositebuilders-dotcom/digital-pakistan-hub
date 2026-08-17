import { useStore } from "@/lib/store-context";
import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "react-router";

export function FloatingWhatsApp() {
  const { whatsappLink } = useStore();
  const location = useLocation();
  // Product pages have their own WhatsApp CTAs and a mobile sticky buy bar,
  // so the floating button is hidden there to avoid overlap.
  if (location.pathname.startsWith("/store/")) return null;
  return (
    <motion.a
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1, type: "spring", stiffness: 260, damping: 18 }}
      href={whatsappLink("Hello! I need help with my order on your store.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105"
    >
      <MessageCircle className="size-6" />
    </motion.a>
  );
}
