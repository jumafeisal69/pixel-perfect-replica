import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Building2, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/lib/business-context";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () =>
    pageHead(
      "Set up your business — BiasharaPro",
      "Register your business, choose your settings and begin your BiasharaPro trial.",
    ),
  component: OnboardingPage,
});
const types = [
  "Retail shop",
  "Wholesale",
  "Restaurant or hotel",
  "Pharmacy",
  "Electronics",
  "Clothing and fashion",
  "Salon or barbershop",
  "Hardware store",
  "Professional services",
  "Other business",
];
function OnboardingPage() {
  const { workspace, business, setBusinessId, refetch } = useBusiness();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState(types[0] ?? "Retail shop");
  const [currency, setCurrency] = useState("TZS");
  const [planId, setPlanId] = useState("");
  const selectedPlan = planId || workspace?.plans[1]?.id || workspace?.plans[0]?.id || "";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedPlan) {
      toast.error("Choose a plan.");
      return;
    }
    const v = new FormData(e.currentTarget);
    setLoading(true);
    const { data, error } = await supabase.rpc("register_business", {
      _name: String(v.get("name")),
      _business_type: type,
      _currency: currency,
      _timezone: String(v.get("timezone")),
      _tax_rate: Number(v.get("taxRate")),
      _plan_id: selectedPlan,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refetch();
    setBusinessId(data);
    toast.success("Your business workspace is ready.");
    await navigate({ to: "/app/dashboard" });
  }
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
          <Brand />
          {business && (
            <Button variant="ghost" asChild>
              <Link to="/app/dashboard">Back to workspace</Link>
            </Button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Building2 />
            </span>
            <p className="mt-7 text-sm font-bold uppercase tracking-[0.2em] text-primary">
              Guided setup
            </p>
            <h1 className="mt-3 text-balance font-display text-4xl font-extrabold tracking-[-0.045em]">
              Let’s set up your business.
            </h1>
            <p className="mt-5 leading-7 text-muted-foreground">
              Your main branch and accounting accounts are created automatically. You can add
              products, staff and branches next.
            </p>
            <div className="mt-8 space-y-3">
              {[
                "14-day trial on your selected plan",
                "TZS, USD and KES support",
                "Secure owner access from the start",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm">
                  <Check className="size-4 text-primary" />
                  {item}
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={submit} className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
            <div className="space-y-2">
              <Label htmlFor="name">Business name</Label>
              <Input
                id="name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                placeholder="e.g. Juma General Store"
              />
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Business type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {types.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["TZS", "KES", "USD"].map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-5 space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <select
                id="timezone"
                name="timezone"
                className="w-full rounded-md border bg-background p-2"
              >
                <option value="Africa/Dar_es_Salaam">Tanzania · East Africa Time</option>
                <option value="Africa/Nairobi">Kenya · East Africa Time</option>
                <option value="Africa/Kampala">Uganda · East Africa Time</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div className="mt-5 space-y-2">
              <Label htmlFor="taxRate">Default sales tax (%)</Label>
              <Input
                id="taxRate"
                name="taxRate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue="0"
              />
            </div>
            <div className="mt-6 space-y-2">
              <Label>Starting plan</Label>
              <div className="grid gap-3 sm:grid-cols-3">
                {workspace?.plans.map((plan) => (
                  <button
                    type="button"
                    key={plan.id}
                    onClick={() => setPlanId(plan.id)}
                    className={`rounded-xl border p-4 text-left ${selectedPlan === plan.id ? "border-primary bg-secondary" : "bg-background"}`}
                  >
                    <span className="font-display font-bold">{plan.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {plan.employee_limit} staff · {plan.branch_limit} branches
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" size="lg" className="mt-8 w-full" disabled={loading}>
              {loading ? "Creating your workspace…" : "Create business workspace"}
              <ArrowRight />
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
