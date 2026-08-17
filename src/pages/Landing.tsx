import { api } from "@/convex/_generated/api";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/store/ProductCard";
import { PaymentSteps } from "@/components/store/PaymentSteps";
import { useStore } from "@/lib/store-context";
import { useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  Clock,
  FileCheck2,
  Headset,
  Heart,
  Landmark,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
};

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  center,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  center?: boolean;
}) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      className={cn("mb-10 max-w-2xl", center && "mx-auto text-center")}
    >
      <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
        <Sparkles className="size-3.5" /> {eyebrow}
      </p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{subtitle}</p>}
    </motion.div>
  );
}

function ProductRow({ products, loading }: { products: ReturnType<typeof useQuery<typeof api.products.featured>>; loading: boolean }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {loading && (
        <div className="col-span-full py-16 text-center text-sm text-muted-foreground">Loading products…</div>
      )}
      {!loading && (products ?? []).length === 0 && (
        <div className="col-span-full rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          New habit-building products are on the way — check back soon.
        </div>
      )}
      {(products ?? []).map((p) => (
        <ProductCard key={p._id} product={p} />
      ))}
    </div>
  );
}

const FAQS = [
  {
    q: "How do I pay?",
    a: "We accept Bank Transfer, Easypaisa and JazzCash. After placing your order you'll see the exact account details and instructions. Send the exact amount, then upload your payment screenshot with the Transaction ID.",
  },
  {
    q: "When will I get my download?",
    a: "As soon as our team verifies your payment — usually within a few hours, and always within 24 hours. The moment your payment is approved, your downloads unlock automatically and you'll get an email.",
  },
  {
    q: "I don't have a card. Can I still buy?",
    a: "Absolutely — that's the point. You don't need a credit or debit card. Pay from any Easypaisa or JazzCash mobile account, or with a simple bank transfer, and you're done.",
  },
  {
    q: "Is it safe to upload my payment screenshot?",
    a: "Yes. Screenshots are stored securely and are only visible to our team for verification. We never share your payment information.",
  },
  {
    q: "What format do the trackers and planners come in?",
    a: "Most products are PDF, Excel or Notion templates that work on your phone and laptop. Each product page lists its exact formats and requirements, so you'll know before you buy.",
  },
  {
    q: "What happens if my payment is rejected?",
    a: "You'll see the reason on your order page and receive an email. Simply re-upload a correct screenshot or transaction ID and we'll verify it again.",
  },
  {
    q: "Can I get a refund?",
    a: "Because digital products are delivered instantly, purchases are generally non-refundable. If a file is defective or doesn't match the description, message us on WhatsApp and we'll make it right.",
  },
  {
    q: "How many times can I download my files?",
    a: "Each product has a download limit (shown on the product page). Files stay available forever as long as you're within the limit — need more? Just message us on WhatsApp.",
  },
];

const TESTIMONIALS = [
  {
    name: "Ayesha Khan",
    role: "Student, Lahore",
    text: "The habit tracker finally got me consistent with my morning routine — 40 days and counting. Payment via Easypaisa took two minutes and my download was unlocked within the hour.",
    stars: 5,
  },
  {
    name: "Muhammad Ali",
    role: "Software engineer, Karachi",
    text: "I've bought every 'productivity' template on the internet, and the time-blocking system is the first one I've actually stuck with. Worth every rupee.",
    stars: 5,
  },
  {
    name: "Fatima Zahra",
    role: "Freelance designer, Islamabad",
    text: "The Ramadan tracker was perfect for my whole family — we all printed our own copies. Clear instructions, secure payment, and the download worked instantly on my phone.",
    stars: 5,
  },
  {
    name: "Hamza Sheikh",
    role: "MBA student, Faisalabad",
    text: "The Notion student kit cleaned up my entire semester. Support replied to my WhatsApp message in minutes when I had a question. Highly recommended.",
    stars: 4,
  },
  {
    name: "Sana Javed",
    role: "Content creator, Rawalpindi",
    text: "The journaling prompts pack is genuinely lovely — 365 days of questions that make you think. Bought it, paid by bank transfer, downloaded before dinner.",
    stars: 5,
  },
  {
    name: "Bilal Ahmed",
    role: "YouTuber, Multan",
    text: "The habit blueprint ebook is the most practical thing I've read about routines. No fluff, no 'just wake up at 5am' nonsense — it's written for real life in Pakistan.",
    stars: 5,
  },
];

const WHY = [
  {
    icon: RefreshCw,
    title: "Habits that actually stick",
    text: "Every product is built around small, repeatable wins — trackers, planners and systems designed to survive real life.",
  },
  {
    icon: ShieldCheck,
    title: "Secure & verified payments",
    text: "Every payment is manually checked by our team before access is granted. Your money and your files are protected.",
  },
  {
    icon: Landmark,
    title: "Made for Pakistan",
    text: "Bank Transfer, Easypaisa and JazzCash — the payment methods you actually use, with clear step-by-step instructions.",
  },
  {
    icon: Headset,
    title: "Real human support",
    text: "Questions? Message us on WhatsApp and a real person will help you — before and after your purchase.",
  },
];

export default function Landing() {
  const { settings, siteName, whatsappLink } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const featured = useQuery(api.products.featured);
  const bestSellers = useQuery(api.products.bestSellers);
  const newArrivals = useQuery(api.products.newArrivals);
  const categories = useQuery(api.categories.listActive);

  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      }
    }
  }, [location.hash]);

  const general = settings?.general;

  return (
    <div className="overflow-x-clip">
      {/* ================= HERO ================= */}
      <section className="relative">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60rem 30rem at 85% -10%, oklch(0.93 0.05 165 / 0.55), transparent 60%), radial-gradient(40rem 24rem at -10% 20%, oklch(0.95 0.03 250 / 0.6), transparent 60%)",
          }}
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
          <motion.div variants={fadeUp} initial="hidden" animate="show">
            <Badge className="mb-5 gap-1.5 border-primary/20 bg-primary/5 px-3 py-1.5 text-primary">
              <Truck className="size-3.5" /> Instant downloads — made in Pakistan
            </Badge>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Build better habits,{" "}
              <span className="text-primary">one day at a time</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Habitzy is your one-stop shop for habit trackers, planners, ebooks and courses that
              actually fit real life in Pakistan. Pay with{" "}
              <strong className="font-semibold text-foreground">Bank Transfer, Easypaisa or JazzCash</strong>,
              upload your receipt, and start building the routine you've been putting off.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" className="cursor-pointer gap-2 text-[15px]" onClick={() => navigate("/store")}>
                Explore products <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="cursor-pointer text-[15px]"
                onClick={() => {
                  navigate("/");
                  setTimeout(() => document.getElementById("bestsellers")?.scrollIntoView({ behavior: "smooth" }), 100);
                }}
              >
                <TrendingUp className="size-4" /> View best sellers
              </Button>
            </div>

            <div className="mt-9 grid max-w-lg grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {[
                { icon: Zap, label: "Instant access" },
                { icon: Lock, label: "Secure payment" },
                { icon: FileCheck2, label: "Verified downloads" },
                { icon: MessageCircle, label: "WhatsApp support" },
              ].map((t) => (
                <div key={t.label} className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                  <t.icon className="size-4 text-primary" /> {t.label}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <div className="relative">
              {/* habit tracker mockup */}
              <div className="rounded-2xl border bg-card p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
                <div className="flex items-center gap-3 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 p-4 text-white">
                  <div className="flex size-11 items-center justify-center rounded-lg bg-white/15">
                    <CalendarCheck className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">12-Month Habit Tracker</p>
                    <p className="text-xs text-white/75">Notion + Excel · Track 12 habits</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  {[
                    { label: "Morning routine", pct: 92 },
                    { label: "Read 20 min", pct: 78 },
                    { label: "Exercise", pct: 64 },
                  ].map((h) => (
                    <div key={h.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-muted-foreground">{h.label}</span>
                        <span className="font-semibold">{h.pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                          style={{ width: `${h.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <div className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" /> 21-day streak
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground line-through">Rs 999</span>{" "}
                    <span className="text-lg font-bold">Rs 699</span>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <div className="h-9 flex-1 rounded-lg bg-primary text-center text-[13px] font-semibold leading-9 text-primary-foreground">
                    Start building
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border">
                    <Heart className="size-4 text-muted-foreground" />
                  </div>
                </div>
              </div>

              {/* floating badges */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -left-4 -top-5 flex items-center gap-2 rounded-xl border bg-card px-3.5 py-2.5 shadow-sm sm:-left-10"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <BadgeCheck className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight">Payment verified</p>
                  <p className="text-[10px] text-muted-foreground">Download unlocked</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                className="absolute -bottom-5 -right-3 flex items-center gap-2 rounded-xl border bg-card px-3.5 py-2.5 shadow-sm sm:-right-8"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  <Banknote className="size-4" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight">Easypaisa · JazzCash</p>
                  <p className="text-[10px] text-muted-foreground">Bank transfer accepted</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= TRUST STRIP ================= */}
      <section className="border-y bg-card/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          {[
            { icon: Clock, title: "Verified in hours", text: "Payments checked fast" },
            { icon: Landmark, title: "3 payment methods", text: "Bank · Easypaisa · JazzCash" },
            { icon: Users, title: "Trusted by builders", text: "Across Pakistan" },
            { icon: RefreshCw, title: "Lifetime access", text: "Download when you want" },
          ].map((s) => (
            <div key={s.title} className="flex items-center gap-3">
              <s.icon className="size-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FEATURED ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          eyebrow="Hand-picked"
          title="Featured habit-builders"
          subtitle="The trackers, planners and guides our customers keep coming back to."
        />
        <ProductRow products={featured} loading={featured === undefined} />
        <div className="mt-8 text-center">
          <Button variant="outline" className="cursor-pointer" onClick={() => navigate("/store")}>
            Browse all products <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>

      {/* ================= BEST SELLERS ================= */}
      <section id="bestsellers" className="border-y bg-stone-50/60 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Customer favourites"
            title="Best sellers"
            subtitle="Proven value — the products other customers buy again and recommend."
          />
          <ProductRow products={bestSellers} loading={bestSellers === undefined} />
        </div>
      </section>

      {/* ================= CATEGORIES ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          eyebrow="Browse by category"
          title="Find your next good habit"
          subtitle="Trackers, planners, ebooks and courses — organised so you can start today."
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {(categories ?? []).map((c, i) => (
            <motion.div
              key={c._id}
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: (i % 5) * 0.05 }}
            >
              <Link
                to={`/store?category=${c.slug}`}
                className="group flex h-full flex-col items-center gap-2 rounded-xl border bg-card p-5 text-center transition-all hover:-translate-y-0.5 hover:border-primary/30"
              >
                <span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Sparkles className="size-5" />
                </span>
                <span className="text-sm font-semibold">{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  {c.productCount} product{c.productCount === 1 ? "" : "s"}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ================= DEAL BANNER ================= */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 p-8 text-white sm:p-12"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-24 size-48 rounded-full bg-white/5" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <Badge className="mb-3 bg-white/15 text-white hover:bg-white/15">
                <Tag className="size-3.5" /> Limited offer
              </Badge>
              <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Start your first habit with 10% off
              </h3>
              <p className="mt-2 max-w-md text-sm text-white/80">
                Use code <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono font-bold">WELCOME10</span> at
                checkout. Minimum order Rs 500.
              </p>
            </div>
            <Button
              size="lg"
              className="cursor-pointer bg-white text-emerald-800 hover:bg-white/90"
              onClick={() => navigate("/store")}
            >
              Shop the offer <ArrowRight className="size-4" />
            </Button>
          </div>
        </motion.div>
      </section>

      {/* ================= NEW RELEASES ================= */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          eyebrow="Fresh off the desk"
          title="New releases"
          subtitle="The latest tools for better routines — be the first to grab them."
        />
        <ProductRow products={newArrivals} loading={newArrivals === undefined} />
      </section>

      {/* ================= WHY CHOOSE US ================= */}
      <section className="border-y bg-stone-50/60 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            center
            eyebrow="Why Habitzy"
            title="A store built around sticking with it"
            subtitle="Simple payments, honest verification and tools that work in the real world."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map((w, i) => (
              <motion.div
                key={w.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.06 }}
                className="rounded-xl border bg-card p-6"
              >
                <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <w.icon className="size-5" />
                </span>
                <h3 className="text-[15px] font-semibold tracking-tight">{w.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{w.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading
          center
          eyebrow="Simple by design"
          title="How it works"
          subtitle="Five easy steps — no card, no confusion. Perfect for first-time buyers."
        />
        <PaymentSteps />
        <div className="mt-8 text-center">
          <Button className="cursor-pointer" size="lg" onClick={() => navigate("/store")}>
            Start building <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="border-y bg-stone-50/60 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            center
            eyebrow="Real customers"
            title="Building better days, together"
            subtitle="Students, freelancers and creators across Pakistan who bought with confidence."
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <motion.figure
                key={t.name}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: (i % 3) * 0.07 }}
                className="rounded-xl border bg-card p-6"
              >
                <div className="mb-3 flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star
                      key={s}
                      className={cn(
                        "size-4",
                        s < t.stars ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30",
                      )}
                    />
                  ))}
                </div>
                <blockquote className="text-sm leading-6 text-muted-foreground">“{t.text}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {t.name.split(" ").map((n) => n[0]).join("")}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading center eyebrow="Questions?" title="Frequently asked questions" />
        <Accordion type="single" collapsible className="rounded-xl border bg-card px-5">
          {FAQS.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="cursor-pointer text-left font-semibold">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl border bg-card p-10 text-center sm:p-14"
        >
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(30rem 16rem at 50% 0%, oklch(0.93 0.05 165 / 0.5), transparent 70%)",
            }}
          />
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your future self says thank you
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-6 text-muted-foreground">
            Pick a tracker, a planner or an ebook, pay the way that suits you, and start today. If
            you ever get stuck, we're one WhatsApp message away.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="cursor-pointer" onClick={() => navigate("/store")}>
              Explore products <ArrowRight className="size-4" />
            </Button>
            <Button size="lg" variant="outline" className="cursor-pointer" asChild>
              <a href={whatsappLink("Hello! I have a question before buying.")} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" /> Ask on WhatsApp
              </a>
            </Button>
          </div>
        </motion.div>
      </section>

      <p className="sr-only">
        {siteName} — {general?.tagline ?? "Build better habits, one day at a time"}
      </p>
    </div>
  );
}
