import { useStore } from "@/lib/store-context";
import { Heart, MessageCircle } from "lucide-react";
import { Link } from "react-router";
import { BrandMark } from "./Navbar";

export function Footer() {
  const { siteName, settings, whatsappLink } = useStore();
  const general = settings?.general;

  return (
    <footer className="border-t bg-stone-50/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="font-bold tracking-tight">{siteName}</span>
          </div>
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            {general?.description ?? "Premium digital products, delivered instantly."}
          </p>
          <p className="text-sm text-muted-foreground">
            Made with <Heart className="inline size-3.5 fill-red-500 text-red-500" /> in Pakistan
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">Shop</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/store" className="hover:text-foreground">All products</Link></li>
            <li><Link to="/store?sort=discount" className="hover:text-foreground">Deals & discounts</Link></li>
            <li><Link to="/store?sort=popular" className="hover:text-foreground">Best sellers</Link></li>
            <li><Link to="/#how-it-works" className="hover:text-foreground">How it works</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">Account</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/dashboard" className="hover:text-foreground">My account</Link></li>
            <li><Link to="/dashboard?tab=orders" className="hover:text-foreground">My orders</Link></li>
            <li><Link to="/dashboard?tab=downloads" className="hover:text-foreground">My downloads</Link></li>
            <li><Link to="/cart" className="hover:text-foreground">Cart</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">Contact</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {general?.phone && <li>{general.phone}</li>}
            {general?.contactEmail && <li className="break-all">{general.contactEmail}</li>}
            <li>
              <a
                href={whatsappLink("Hello! I have a question about your digital products.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"
              >
                <MessageCircle className="size-4" /> Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          <p>Payments: Bank Transfer · Easypaisa · JazzCash</p>
        </div>
      </div>
    </footer>
  );
}
