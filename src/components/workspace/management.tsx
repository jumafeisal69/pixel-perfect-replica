import { exportExcel } from "@/lib/report-export";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { inviteEmployee } from "@/lib/workspace.functions";
import { Records, Field, exportCsv } from "@/components/workspace/records";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { z } from "zod";
import { financialStatements, validateProofFile } from "@/lib/financial-rules";
import { Download, Printer } from "lucide-react";
export function Finance() {
  const { business, branches, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const { data: expenses = [] } = useQuery({
    queryKey: ["expenses", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .eq("business_id", business?.id ?? "")
        .order("expense_date", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.rpc("record_expense", {
      _business_id: business?.id ?? "",
      _branch_id: branches[0]?.id ?? "",
      _category: String(f.get("category")),
      _description: String(f.get("description")),
      _amount: Number(f.get("amount")),
      _payment_account: "cash",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Expense recorded");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Finance</h1>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="font-bold">Expenses</h2>
          <div className="mt-4 rounded-lg border bg-card">
            {expenses.map((e) => (
              <div key={e.id} className="flex justify-between border-b p-4">
                <div>
                  <p className="text-sm font-semibold">{e.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {e.expense_date} · {e.category}
                  </p>
                </div>
                <span className="text-sm font-bold">
                  {formatMoney(e.amount, business?.currency)}
                </span>
              </div>
            ))}
            {!expenses.length && (
              <p className="p-12 text-center text-muted-foreground">No expenses yet.</p>
            )}
          </div>
        </section>
        <form onSubmit={save} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Record expense</h2>
          <Field name="category" label="Category" />
          <Field name="description" label="Description" />
          <Field name="amount" label="Amount" type="number" />
          <Button type="submit" disabled={!hasAccess}>
            Save expense
          </Button>
        </form>
      </div>
    </>
  );
}
export function Reports() {
  const { business } = useBusiness();
  const { data: lines = [] } = useQuery({
    queryKey: ["ledger", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal_lines")
        .select("*,accounts(code,name,type),journal_entries(entry_date,memo)")
        .eq("business_id", business?.id ?? "")
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: accounts = [] } = useQuery({
    queryKey: ["financial-summary", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("financial_summary", {
        _business_id: business?.id ?? "",
      });
      if (error) throw error;
      return z
        .array(
          z.object({
            code: z.string(),
            name: z.string(),
            type: z.string(),
            debit: z.number(),
            credit: z.number(),
          }),
        )
        .parse(data);
    },
  });
  const statements = financialStatements(accounts);
  return (
    <>
      <div className="flex flex-wrap justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Financial reports</h1>
        <div className="no-print flex gap-2">
          <Button variant="outline" onClick={() => exportExcel(accounts, "trial-balance")}>
            <Download />
            Excel
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            Print / PDF
          </Button>
        </div>
      </div>
      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Income", statements.income],
          ["Expenses & cost of sales", statements.expenses],
          ["Net profit", statements.profit],
        ].map(([label, value]) => (
          <article key={String(label)} className="rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-3 text-xl font-bold">
              {formatMoney(Number(value), business?.currency)}
            </p>
          </article>
        ))}
      </div>
      <h2 className="mt-8 font-bold">Balance sheet</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          ["Assets", statements.assets],
          ["Liabilities", statements.liabilities],
          ["Equity including profit", statements.equity],
        ].map(([label, value]) => (
          <div key={String(label)} className="border-b py-3">
            <p className="text-sm">{label}</p>
            <p className="mt-2 font-bold">{formatMoney(Number(value), business?.currency)}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-8 font-bold">Trial balance</h2>
      <div className="mt-4 overflow-auto rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="p-4">Account</th>
              <th className="p-4">Debit</th>
              <th className="p-4">Credit</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.code} className="border-t">
                <td className="p-4">
                  {a.code} · {a.name}
                </td>
                <td className="p-4">
                  {formatMoney(Math.max(0, a.debit - a.credit), business?.currency)}
                </td>
                <td className="p-4">
                  {formatMoney(Math.max(0, a.credit - a.debit), business?.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lines.length && (
          <p className="p-12 text-center text-muted-foreground">No journal entries yet.</p>
        )}
      </div>
      <h2 className="mt-8 font-bold">General ledger</h2>
      <div className="mt-4 overflow-auto rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="p-4">Date</th>
              <th className="p-4">Account</th>
              <th className="p-4">Description</th>
              <th className="p-4">Debit</th>
              <th className="p-4">Credit</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="p-4">{l.journal_entries?.entry_date}</td>
                <td className="p-4">{l.accounts?.name}</td>
                <td className="p-4">{l.journal_entries?.memo}</td>
                <td className="p-4">{l.debit}</td>
                <td className="p-4">{l.credit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function Team() {
  const { business, branches, hasAccess } = useBusiness();
  const { data: templates = [] } = useQuery({ queryKey: ["custom-roles",business?.id], enabled: !!business, queryFn: async () => { const {data,error}=await supabase.from("role_templates").select("*").eq("business_id",business?.id??""); if(error)throw error; return data??[]; } });
  const invite = useServerFn(inviteEmployee);
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const { data: roles = [] } = useQuery({
    queryKey: ["team", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("*")
        .eq("business_id", business?.id ?? "");
      return data ?? [];
    },
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaving(true);
    try {
      await invite({
        data: {
          businessId: business?.id ?? "",
          branchId: String(f.get("branch")),
          email: String(f.get("email")),
          customRoleId: String(f.get("customRole")) || null,
          role: z
            .enum(["manager", "accountant", "cashier", "salesperson", "storekeeper"])
            .parse(f.get("role")),
        },
      });
      await qc.invalidateQueries();
      toast.success("Invitation sent");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invitation failed");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <Records kind="branches" />
      <section className="mt-10">
        <h2 className="text-2xl font-bold">Team members</h2>
        <div className="mt-4 rounded-lg border bg-card p-5">
          {roles.map((r) => (
            <p key={r.id} className="border-b py-3 text-sm">
              <span className="font-semibold capitalize">{r.role}</span> · {r.user_id.slice(0, 8)}
            </p>
          ))}
        </div>
        <form onSubmit={submit} className="mt-6 max-w-lg space-y-4 rounded-lg border bg-card p-5">
          <h3 className="font-bold">Invite team member</h3>
          <Field name="email" label="Email" type="email" />
          <Label htmlFor="role">Role</Label>
          <select id="role" name="role" className="w-full rounded-md border bg-background p-2">
            {["manager", "accountant", "cashier", "salesperson", "storekeeper"].map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <Label htmlFor="customRole">Custom role (optional)</Label>
          <select id="customRole" name="customRole" className="w-full rounded-md border bg-background p-2"><option value="">Use standard role</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <Label htmlFor="branch">Branch</Label>
          <select id="branch" name="branch" className="w-full rounded-md border bg-background p-2">
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={saving || !hasAccess}>
            {saving ? "Inviting…" : "Send invitation"}
          </Button>
        </form>
      </section>
    </>
  );
}
export function Subscription() {
  const { business, workspace, subscription, refetch } = useBusiness();
  const { data: instructions } = useQuery({
    queryKey: ["payment-instructions"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("payment_instructions");
      if (error) throw error;
      return z
        .object({ merchant_details: z.string().optional(), support_note: z.string().optional() })
        .passthrough()
        .parse(data);
    },
  });
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const { data: payments = [] } = useQuery({
    queryKey: ["payments", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data } = await supabase
        .from("payment_submissions")
        .select("*")
        .eq("business_id", business?.id ?? "")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!business || !workspace) return;
    const f = new FormData(e.currentTarget);
    const plan = workspace.plans.find((p) => p.id === f.get("plan"));
    if (!plan) return;
    setSaving(true);
    try {
      const file = f.get("proof");
      let path: null | string = null;
      if (file instanceof File && file.size) {
        if (!validateProofFile(file.type, file.size))
          throw new Error("Use JPG, PNG, WebP or PDF up to 5MB.");
        path = `${business.id}/${crypto.randomUUID()}.${file.type === "application/pdf" ? "pdf" : "image"}`;
        const { error } = await supabase.storage.from("payment-proofs").upload(path, file);
        if (error) throw error;
      }
      const { error } = await supabase
        .from("payment_submissions")
        .insert({
          business_id: business.id,
          plan_id: plan.id,
          amount: plan.price,
          reference: String(f.get("reference")),
          payment_method: String(f.get("method")),
          proof_path: path,
          submitted_by: workspace.userId,
        });
      if (error) throw error;
      await qc.invalidateQueries();
      await refetch();
      toast.success("Payment submitted for verification");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Subscription</h1>
      <div className="mt-6 rounded-lg border bg-card p-6">
        <p className="font-bold">
          {subscription?.subscription_plans?.name ?? "No plan"} · {subscription?.status}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Expires {subscription ? new Date(subscription.expires_at).toLocaleDateString() : "—"}
        </p>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Submit renewal payment</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {instructions?.merchant_details ||
              "Contact support for verified merchant payment details before sending money."}{" "}
            A proof upload does not activate your subscription.
          </p>
          <Label htmlFor="plan">Plan</Label>
          <select id="plan" name="plan" className="w-full rounded-md border bg-background p-2">
            {workspace?.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {formatMoney(p.price, p.currency)}
              </option>
            ))}
          </select>
          <Label htmlFor="method">Payment method</Label>
          <select id="method" name="method" className="w-full rounded-md border bg-background p-2">
            <option value="mpesa">M-Pesa</option>
            <option value="airtel_money">Airtel Money</option>
            <option value="mixx_by_yas">Mixx by Yas</option>
            <option value="bank">Bank</option>
          </select>
          <Field name="reference" label="Transaction reference" />
          <div className="space-y-2">
            <Label htmlFor="proof">Payment proof (optional)</Label>
            <Input
              id="proof"
              name="proof"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
            />
          </div>
          <Button disabled={saving}>{saving ? "Submitting…" : "Submit for verification"}</Button>
        </form>
        <section>
          <h2 className="font-bold">Payment history</h2>
          {payments.map((p) => (
            <div key={p.id} className="mt-3 rounded-lg border bg-card p-4">
              <p className="text-sm font-bold">
                {p.reference} · {p.status}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {formatMoney(p.amount, business?.currency)}
              </p>
              {p.review_note && <p className="mt-2 text-sm">{p.review_note}</p>}
            </div>
          ))}
          {!payments.length && (
            <p className="mt-5 text-sm text-muted-foreground">No payment submissions yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
export function Support() {
  const { business, workspace } = useBusiness();
  const qc = useQueryClient();
  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data } = await supabase
        .from("support_tickets")
        .select("*,support_messages(*)")
        .eq("business_id", business?.id ?? "")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!business || !workspace) return;
    const f = new FormData(e.currentTarget);
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        business_id: business.id,
        subject: String(f.get("subject")),
        created_by: workspace.userId,
      })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    const { error: msgError } = await supabase
      .from("support_messages")
      .insert({
        ticket_id: data.id,
        sender_id: workspace.userId,
        message: String(f.get("message")),
      });
    if (msgError) {
      toast.error(msgError.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Support request submitted");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Support</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">New request</h2>
          <Field name="subject" label="Subject" />
          <Field name="message" label="Message" />
          <Button type="submit">Send request</Button>
        </form>
        <section>
          {tickets.map((t) => (
            <article key={t.id} className="mb-4 rounded-lg border bg-card p-5">
              <p className="font-bold">
                {t.subject}
                <span className="ml-3 text-xs font-normal text-primary">{t.status}</span>
              </p>
              {t.support_messages.map((m) => (
                <p key={m.id} className="mt-3 border-t pt-3 text-sm text-muted-foreground">
                  {m.message}
                </p>
              ))}
            </article>
          ))}
          {!tickets.length && <p className="text-sm text-muted-foreground">No requests yet.</p>}
        </section>
      </div>
    </>
  );
}
