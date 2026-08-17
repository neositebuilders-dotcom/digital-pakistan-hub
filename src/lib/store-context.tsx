import { api } from "@/convex/_generated/api";
import { useAction, useQuery } from "convex/react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";

export interface PublicSettings {
  storeReady: boolean;
  general: {
    siteName: string;
    tagline: string;
    description: string;
    contactEmail: string;
    whatsapp: string;
    phone: string;
    logoUrl: string;
    socials: Record<string, string>;
  };
  payments: {
    enabledMethods: string[];
    bank: Record<string, unknown>;
    easypaisa: Record<string, unknown>;
    jazzcash: Record<string, unknown>;
  };
  store: {
    currency: string;
    currencyLabel: string;
    orderInfo: string;
  };
}

export interface StoreCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  productCount: number;
}

interface StoreContextValue {
  settings: PublicSettings | undefined;
  categories: StoreCategory[] | undefined;
  siteName: string;
  whatsappLink: (message?: string) => string;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function waLink(number: string, message?: string): string {
  const digits = (number ?? "").replace(/[^0-9]/g, "");
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me";
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const settings = useQuery(api.settings.getPublic);
  const categories = useQuery(api.categories.listActive);
  const seedStore = useAction(api.seed.seedStore);

  // One-time bootstrap: seed demo data when the store has never been set up.
  useEffect(() => {
    if (settings && !settings.storeReady) {
      seedStore().catch((err) => console.warn("[seed] failed:", err));
    }
  }, [settings, seedStore]);

  const value = useMemo<StoreContextValue>(() => {
    const siteName = settings?.general.siteName ?? "Digital Store";
    return {
      settings,
      categories,
      siteName,
      whatsappLink: (message?: string) =>
        waLink(settings?.general.whatsapp ?? "", message),
    };
  }, [settings, categories]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
