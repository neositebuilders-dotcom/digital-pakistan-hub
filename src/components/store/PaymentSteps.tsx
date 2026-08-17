import { Download, FileCheck2, Landmark, ShoppingBag, Upload } from "lucide-react";

const STEPS = [
  {
    icon: ShoppingBag,
    title: "1. Choose your product",
    text: "Browse the store and pick the digital product you need.",
  },
  {
    icon: Landmark,
    title: "2. Pay the easy way",
    text: "Pay with Bank Transfer, Easypaisa or JazzCash — no card needed.",
  },
  {
    icon: Upload,
    title: "3. Upload your proof",
    text: "Upload the payment screenshot with your Transaction ID.",
  },
  {
    icon: FileCheck2,
    title: "4. We verify",
    text: "We confirm your payment — usually within a few hours.",
  },
  {
    icon: Download,
    title: "5. Download instantly",
    text: "Your downloads unlock automatically. Keep them forever.",
  },
];

export function PaymentSteps({ id }: { id?: string }) {
  return (
    <div id={id} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
      {STEPS.map((step, i) => (
        <div key={step.title} className="relative rounded-xl border bg-card p-5">
          <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <step.icon className="size-5" />
          </div>
          <p className="text-sm font-semibold tracking-tight">{step.title}</p>
          <p className="mt-1.5 text-[13px] leading-5 text-muted-foreground">{step.text}</p>
          {i < STEPS.length - 1 && (
            <span className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-lg text-muted-foreground/40 lg:block">
              →
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
