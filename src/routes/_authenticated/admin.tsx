import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { pageHead } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/brand";
import { Field } from "@/components/workspace/records";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    pageHead(
      "Platform administration — BiasharaPro",
      "Secure BiasharaPro platform administration.",
    ),
  component: Admin,
});
const tabs = [
  "Businesses",
  "Payments",
  "Plans",
  "Support",
  "Announcements",
  "Activity",
  "Settings",
] as const;
function Admin() {
  const { workspace } = useBusiness();
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Businesses");
  const admin = workspace?.roles.some((r) => r.role === "super_admin" && r.business_id === null);
  const { data, error } = useQuery({
    queryKey: ["admin-data"],
    enabled: admin === true,
    queryFn: async () => {
      const verified = await supabase.rpc("is_super_admin");
      if (verified.error || !verified.data) throw new Error("Super Admin required");
      const [p, t, a, c, s] = await Promise.all([
        supabase
          .from("payment_submissions")
          .select("*,businesses(name)")
          .order("created_at", { ascending: false })
          .limit(500),
        supabase
          .from("support_tickets")
          .select("*,businesses(name),support_messages(*)")
          .order("created_at", { ascending: false })
          .limit(500),
        supabase
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("contact_messages")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("platform_settings").select("*"),
      ]);
      if (p.error || t.error || a.error || c.error || s.error)
        throw new Error("Admin records could not load");
      return {
        payments: p.data ?? [],
        tickets: t.data ?? [],
        activity: a.data ?? [],
        contacts: c.data ?? [],
        settings: s.data ?? [],
      };
    },
  });
  async function refresh() {
    await qc.invalidateQueries();
  }
  async function review(id: string, approve: boolean) {
    if (
      approve &&
      !window.confirm("Confirm this payment was independently verified with the payment provider?")
    )
      return;
    const note = window.prompt("Verification note");
    if (note === null) return;
    const { error } = await supabase.rpc("review_subscription_payment", {
      _payment_id: id,
      _approve: approve,
      _note: note,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    toast.success(approve ? "Payment approved" : "Payment rejected");
  }
  async function status(id: string, status: string) {
    const { error } = await supabase.rpc("set_business_status", {
      _business_id: id,
      _status: status,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
  }
  async function extend(id: string) {
    const days = Number(window.prompt("Days to extend (negative to reduce)"));
    if (!Number.isInteger(days) || days === 0) return;
    const { error } = await supabase.rpc("extend_subscription", { _business_id: id, _days: days });
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    toast.success("Subscription adjusted");
  }
  async function proof(path: string) {
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 60);
    if (error) {
      toast.error("Proof could not open");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }
  async function savePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const payload = {
        name: z.string().trim().min(2).max(80).parse(f.get("name")),
        description: z.string().min(2).max(500).parse(f.get("description")),
        price: z.coerce.number().nonnegative().parse(f.get("price")),
        duration_days: z.coerce.number().int().positive().parse(f.get("days")),
        employee_limit: z.coerce.number().int().positive().parse(f.get("employees")),
        branch_limit: z.coerce.number().int().positive().parse(f.get("branches")),
        storage_limit_mb: z.coerce.number().int().positive().parse(f.get("storage")),
        capabilities: { accounting: f.has("accounting"), advanced_reports: f.has("advanced_reports") },
        features: String(f.get("features"))
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      };
      const id = String(f.get("id") ?? "");
      const result = id
        ? await supabase.from("subscription_plans").update(payload).eq("id", id)
        : await supabase.from("subscription_plans").insert(payload);
      if (result.error) throw result.error;
      await refresh();
      toast.success("Plan saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Plan could not save");
    }
  }
  async function reply(id: string) {
    const message = window.prompt("Support reply");
    if (!message || !workspace) return;
    const { error } = await supabase
      .from("support_messages")
      .insert({ ticket_id: id, sender_id: workspace.userId, message });
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
  }
  async function resolve(id: string) {
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "resolved" })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
  }
  async function announce(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!workspace) return;
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("announcements")
      .insert({
        title: String(f.get("title")),
        message: String(f.get("message")),
        created_by: workspace.userId,
      });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Announcement published");
    await refresh();
  }
  async function settings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase
      .from("platform_settings")
      .update({
        value: {
          merchant_details: String(f.get("merchant")),
          support_note: String(f.get("support")),
        },
        updated_by: workspace?.userId ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("key", "payment_instructions");
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Payment instructions saved");
    await refresh();
  }
  if (workspace && !admin)
    return (
      <div className="p-12">
        <h1 className="text-2xl font-bold">Platform access restricted</h1>
        <p className="mt-4 text-muted-foreground">
          This area requires verified Super Admin access.
        </p>
      </div>
    );
  if (!workspace) return <p className="p-12">Loading administration…</p>;
  return (
    <div className="mx-auto max-w-7xl p-5 lg:p-8">
      <div className="flex justify-between">
        <Brand />
        <Button variant="outline" asChild>
          <Link to="/app/dashboard">Business workspace</Link>
        </Button>
      </div>
      <h1 className="mt-10 text-3xl font-extrabold">Platform administration</h1>
      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Registered businesses", workspace.businesses.length],
          ["Pending payments", data?.payments.filter((p) => p.status === "pending").length ?? 0],
          ["Open support requests", data?.tickets.filter((t) => t.status === "open").length ?? 0],
        ].map(([label, count]) => (
          <article key={String(label)} className="rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-3 text-3xl font-extrabold">{count}</p>
          </article>
        ))}
      </div>
      <div className="mb-7 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button key={t} variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>
      {error && <p className="text-destructive">Could not load administrative records.</p>}
      {tab === "Businesses" && (
        <div className="rounded-lg border bg-card">
          {workspace.businesses.map((b) => {
            const sub = workspace.subscriptions.find((s) => s.business_id === b.id);
            return (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b p-5"
              >
                <div>
                  <p className="font-bold">{b.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Registered {new Date(b.created_at).toLocaleDateString()} · {b.status} ·{" "}
                    {sub?.subscription_plans?.name}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Expires {sub ? new Date(sub.expires_at).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => extend(b.id)}>
                    Adjust duration
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => status(b.id, b.status === "active" ? "suspended" : "active")}
                  >
                    {b.status === "active" ? "Suspend" : "Reactivate"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "Payments" && (
        <section>
          {data?.payments.map((p) => (
            <article key={p.id} className="mb-4 rounded-lg border bg-card p-5">
              <p className="font-bold">
                {p.businesses?.name} · {p.reference}
              </p>
              <p className="mt-2 text-sm">
                {formatMoney(p.amount)} · {p.payment_method} · {p.status}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.proof_path && (
                  <Button variant="outline" onClick={() => proof(p.proof_path ?? "")}>
                    Review proof
                  </Button>
                )}
                {p.status === "pending" && (
                  <>
                    <Button onClick={() => review(p.id, true)}>Approve verified payment</Button>
                    <Button variant="outline" onClick={() => review(p.id, false)}>
                      Reject
                    </Button>
                  </>
                )}
              </div>
              {p.review_note && (
                <p className="mt-3 text-sm text-muted-foreground">{p.review_note}</p>
              )}
            </article>
          ))}
          {!data?.payments.length && <p className="text-muted-foreground">No payment records.</p>}
        </section>
      )}
      {tab === "Plans" && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[...workspace.plans, null].map((plan, index) => (
            <form
              key={plan?.id ?? "new"}
              onSubmit={savePlan}
              className="space-y-4 rounded-lg border bg-card p-5"
            >
              <h2 className="font-bold">{plan?.name ?? "New plan"}</h2>
              <input type="hidden" name="id" value={plan?.id ?? ""} />
              <Field name="name" label="Plan name" value={plan?.name ?? ""} />
              <Field name="description" label="Description" value={plan?.description ?? ""} />
              <Field name="price" label="Price (TZS)" type="number" value={plan?.price ?? 0} />
              <Field
                name="days"
                label="Duration (days)"
                type="number"
                value={plan?.duration_days ?? 30}
              />
              <Field
                name="employees"
                label="Staff limit"
                type="number"
                value={plan?.employee_limit ?? 3}
              />
              <Field
                name="branches"
                label="Branch limit"
                type="number"
                value={plan?.branch_limit ?? 1}
              />
              <Field
                name="storage"
                label="Storage allowance (MB)"
                type="number"
                value={plan?.storage_limit_mb ?? 500}
              />
              <Field
                name="features"
                label="Features (comma separated)"
                required={false}
                value={Array.isArray(plan?.features) ? plan.features.join(", ") : ""}
              />
              <Button type="submit">
                {index === workspace.plans.length ? "Create plan" : "Save plan"}
              </Button>
              <fieldset className="space-y-2 border-t pt-4"><legend className="text-sm font-semibold">Included capabilities</legend>{["accounting","advanced_reports"].map(feature=><label key={feature} className="flex items-center gap-2 text-sm"><input type="checkbox" name={feature} defaultChecked={!plan || (typeof plan.capabilities === "object" && plan.capabilities !== null && !Array.isArray(plan.capabilities) && plan.capabilities[feature] === true)} />{feature === "accounting" ? "Accounting" : "Advanced reports"}</label>)}</fieldset>
            </form>
          ))}
        </div>
      )}
      {tab === "Support" && (
        <section>
          {data?.tickets.map((t) => (
            <article className="mb-4 rounded-lg border bg-card p-5" key={t.id}>
              <h2 className="font-bold">{t.subject}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.businesses?.name} · {t.status}
              </p>
              {t.support_messages.map((m) => (
                <p key={m.id} className="mt-3 border-t pt-3 text-sm">
                  {m.message}
                </p>
              ))}
              <div className="mt-4 flex gap-2">
                <Button onClick={() => reply(t.id)}>Reply</Button>
                <Button variant="outline" onClick={() => resolve(t.id)}>
                  Resolve
                </Button>
              </div>
            </article>
          ))}
          <h2 className="my-6 text-xl font-bold">Contact enquiries</h2>
          {data?.contacts.map((c) => (
            <article key={c.id} className="mb-3 rounded-lg border bg-card p-5">
              <p className="font-bold">{c.name}</p>
              <p className="text-sm text-primary">{c.email}</p>
              <p className="mt-3 text-sm">{c.message}</p>
            </article>
          ))}
        </section>
      )}
      {tab === "Announcements" && (
        <form onSubmit={announce} className="max-w-lg space-y-4 rounded-lg border bg-card p-5">
          <Field name="title" label="Title" />
          <Field name="message" label="Message" />
          <Button type="submit">Publish announcement</Button>
        </form>
      )}
      {tab === "Activity" && (
        <div className="overflow-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="p-4">Time</th>
                <th className="p-4">Action</th>
                <th className="p-4">Record</th>
              </tr>
            </thead>
            <tbody>
              {data?.activity.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-4">{new Date(a.created_at).toLocaleString()}</td>
                  <td className="p-4">{a.action}</td>
                  <td className="p-4">{a.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "Settings" && (
        <form onSubmit={settings} className="max-w-xl space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Manual payment instructions</h2>
          <Label htmlFor="merchant">Verified merchant or bank details</Label>
          <textarea
            id="merchant"
            name="merchant"
            required
            maxLength={2000}
            className="min-h-32 w-full rounded-md border bg-background p-3"
          />
          <Field name="support" label="Support note" required={false} />
          <Button type="submit">Save instructions</Button>
        </form>
      )}
    </div>
  );
}
