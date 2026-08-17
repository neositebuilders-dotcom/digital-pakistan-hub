import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Section = "general" | "payments" | "email" | "store";

export default function AdminSettings() {
  const settings = useQuery(api.settings.getAll);
  const update = useMutation(api.settings.update);

  const [general, setGeneral] = useState<Record<string, unknown>>({});
  const [payments, setPayments] = useState<Record<string, unknown>>({});
  const [email, setEmail] = useState<Record<string, unknown>>({});
  const [store, setStore] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState<Section | null>(null);

  useEffect(() => {
    if (settings) {
      setGeneral(settings.general ?? {});
      setPayments(settings.payments ?? {});
      setEmail(settings.email ?? {});
      setStore(settings.store ?? {});
    }
  }, [settings]);

  if (!settings) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading settings…
      </div>
    );
  }

  const save = async (section: Section, value: Record<string, unknown>) => {
    setSaving(section);
    try {
      await update({ section, value });
      toast.success("Settings saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(null);
    }
  };

  const text = (section: Section, key: string) =>
    typeof (section === "general" ? general : section === "payments" ? payments : section === "email" ? email : store)[key] === "string"
      ? String((section === "general" ? general : section === "payments" ? payments : section === "email" ? email : store)[key] ?? "")
      : "";

  const setText = (section: Section, key: string, value: string) => {
    const setter = section === "general" ? setGeneral : section === "payments" ? setPayments : section === "email" ? setEmail : setStore;
    setter((prev) => ({ ...prev, [key]: value }));
  };

  const enabledMethods = Array.isArray(payments.enabledMethods)
    ? (payments.enabledMethods as string[])
    : ["bank", "easypaisa", "jazzcash"];

  const toggleMethod = (method: string, on: boolean) => {
    setPayments((prev) => ({
      ...prev,
      enabledMethods: on
        ? [...enabledMethods, method]
        : enabledMethods.filter((m) => m !== method),
    }));
  };

  const paymentObj = (method: "bank" | "easypaisa" | "jazzcash") =>
    (payments[method] as Record<string, unknown>) ?? {};
  const setPaymentField = (method: "bank" | "easypaisa" | "jazzcash", key: string, value: string) => {
    setPayments((prev) => ({
      ...prev,
      [method]: { ...paymentObj(method), [key]: value },
    }));
  };

  const SaveButton = ({ section }: { section: Section }) => (
    <Button
      className="cursor-pointer"
      disabled={saving === section}
      onClick={() => save(section, section === "general" ? general : section === "payments" ? payments : section === "email" ? email : store)}
    >
      {saving === section ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save {section}
    </Button>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Store name, payment accounts, email and download configuration — nothing is hard-coded.
        </p>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general" className="cursor-pointer">General</TabsTrigger>
          <TabsTrigger value="payments" className="cursor-pointer">Payments</TabsTrigger>
          <TabsTrigger value="email" className="cursor-pointer">Email</TabsTrigger>
          <TabsTrigger value="store" className="cursor-pointer">Store</TabsTrigger>
        </TabsList>

        {/* ---------- General ---------- */}
        <TabsContent value="general" className="space-y-6">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Business details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Website name</Label>
                <Input value={text("general", "siteName")} onChange={(e) => setText("general", "siteName", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Tagline</Label>
                <Input value={text("general", "tagline")} onChange={(e) => setText("general", "tagline", e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Website description</Label>
                <Textarea value={text("general", "description")} onChange={(e) => setText("general", "description", e.target.value)} rows={3} />
              </div>
              <div className="space-y-1.5">
                <Label>Contact email</Label>
                <Input value={text("general", "contactEmail")} onChange={(e) => setText("general", "contactEmail", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp number (international format)</Label>
                <Input value={text("general", "whatsapp")} onChange={(e) => setText("general", "whatsapp", e.target.value)} placeholder="923001234567" />
              </div>
              <div className="space-y-1.5">
                <Label>Phone number</Label>
                <Input value={text("general", "phone")} onChange={(e) => setText("general", "phone", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Logo URL (optional)</Label>
                <Input value={text("general", "logoUrl")} onChange={(e) => setText("general", "logoUrl", e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
              {["facebook", "instagram", "tiktok", "youtube"].map((s) => (
                <div key={s} className="space-y-1.5">
                  <Label className="capitalize">{s} URL</Label>
                  <Input
                    value={String((general.socials as Record<string, unknown> | undefined)?.[s] ?? "")}
                    onChange={(e) =>
                      setGeneral((prev) => ({
                        ...prev,
                        socials: { ...((prev.socials as Record<string, unknown>) ?? {}), [s]: e.target.value },
                      }))
                    }
                    placeholder={`https://${s}.com/…`}
                  />
                </div>
              ))}
            </div>
            <SaveButton section="general" />
          </Card>
        </TabsContent>

        {/* ---------- Payments ---------- */}
        <TabsContent value="payments" className="space-y-6">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Enabled payment methods</h2>
            <div className="flex flex-wrap gap-4">
              {[
                { id: "bank", label: "Bank Transfer" },
                { id: "easypaisa", label: "Easypaisa" },
                { id: "jazzcash", label: "JazzCash" },
              ].map((m) => (
                <label key={m.id} className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <Checkbox
                    checked={enabledMethods.includes(m.id)}
                    onCheckedChange={(v) => toggleMethod(m.id, !!v)}
                    className="cursor-pointer"
                  />
                  {m.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Only enabled methods are shown to customers at checkout.
            </p>
          </Card>

          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Bank Transfer details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {["bankName", "accountTitle", "accountNumber", "iban", "branch"].map((f) => (
                <div key={f} className="space-y-1.5">
                  <Label className="capitalize">{f.replace(/([A-Z])/g, " $1")}</Label>
                  <Input
                    value={String(paymentObj("bank")[f] ?? "")}
                    onChange={(e) => setPaymentField("bank", f, e.target.value)}
                  />
                </div>
              ))}
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Payment instructions</Label>
                <Textarea
                  value={String(paymentObj("bank").instructions ?? "")}
                  onChange={(e) => setPaymentField("bank", "instructions", e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          </Card>

          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Easypaisa details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Account name</Label><Input value={String(paymentObj("easypaisa").accountName ?? "")} onChange={(e) => setPaymentField("easypaisa", "accountName", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Easypaisa number</Label><Input value={String(paymentObj("easypaisa").number ?? "")} onChange={(e) => setPaymentField("easypaisa", "number", e.target.value)} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>Payment instructions</Label><Textarea value={String(paymentObj("easypaisa").instructions ?? "")} onChange={(e) => setPaymentField("easypaisa", "instructions", e.target.value)} rows={2} /></div>
            </div>
          </Card>

          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">JazzCash details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Account name</Label><Input value={String(paymentObj("jazzcash").accountName ?? "")} onChange={(e) => setPaymentField("jazzcash", "accountName", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>JazzCash number</Label><Input value={String(paymentObj("jazzcash").number ?? "")} onChange={(e) => setPaymentField("jazzcash", "number", e.target.value)} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>Payment instructions</Label><Textarea value={String(paymentObj("jazzcash").instructions ?? "")} onChange={(e) => setPaymentField("jazzcash", "instructions", e.target.value)} rows={2} /></div>
            </div>
          </Card>

          <SaveButton section="payments" />
        </TabsContent>

        {/* ---------- Email ---------- */}
        <TabsContent value="email" className="space-y-6">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Email notifications</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Business email (receives notifications)</Label>
                <Input value={text("email", "businessEmail")} onChange={(e) => setText("email", "businessEmail", e.target.value)} placeholder="you@business.com" />
              </div>
              <div className="space-y-1.5">
                <Label>Sender name</Label>
                <Input value={text("email", "senderName")} onChange={(e) => setText("email", "senderName", e.target.value)} />
              </div>
            </div>
            <div className="space-y-3 border-t pt-4">
              {[
                { key: "enabled", label: "Send transactional emails", desc: "Order confirmations, payment updates, download notifications" },
                { key: "notifyNewOrder", label: "Notify me on new orders", desc: "When a customer places an order" },
                { key: "notifyNewPayment", label: "Notify me on payment submission", desc: "When a customer uploads payment proof" },
                { key: "notifyPaymentApproved", label: "Notify me on approval", desc: "When you approve a payment" },
                { key: "notifyPaymentRejected", label: "Notify me on rejection", desc: "When you reject a payment" },
              ].map((t) => (
                <div key={t.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium">{t.label}</p>
                    <p className="text-xs text-muted-foreground">{t.desc}</p>
                  </div>
                  <Switch
                    checked={email[t.key] !== false}
                    onCheckedChange={(v) => setEmail((prev) => ({ ...prev, [t.key]: v }))}
                    className="cursor-pointer"
                  />
                </div>
              ))}
            </div>
            <p className="rounded-lg border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
              Emails are sent through the project's built-in email integration — no SMTP setup needed.
            </p>
            <SaveButton section="email" />
          </Card>
        </TabsContent>

        {/* ---------- Store ---------- */}
        <TabsContent value="store" className="space-y-6">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Store preferences</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Input value={text("store", "currency")} onChange={(e) => setText("store", "currency", e.target.value)} placeholder="PKR" />
              </div>
              <div className="space-y-1.5">
                <Label>Currency label</Label>
                <Input value={text("store", "currencyLabel")} onChange={(e) => setText("store", "currencyLabel", e.target.value)} placeholder="Rs" />
              </div>
              <div className="space-y-1.5">
                <Label>Default download limit (per file)</Label>
                <Input
                  type="number"
                  min="1"
                  value={String(store.defaultDownloadLimit ?? "")}
                  onChange={(e) => setStore((prev) => ({ ...prev, defaultDownloadLimit: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Order info (shown to customers after checkout)</Label>
                <Textarea value={text("store", "orderInfo")} onChange={(e) => setText("store", "orderInfo", e.target.value)} rows={3} />
              </div>
            </div>
            <SaveButton section="store" />
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
