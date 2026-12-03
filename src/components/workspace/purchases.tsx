import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/workspace/records";
import { toast } from "sonner";
export function Purchases() {
  const { business, branches, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const { data } = useQuery({
    queryKey: ["purchases", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const [p, s, o] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("business_id", business?.id ?? "")
          .eq("kind", "product"),
        supabase
          .from("suppliers")
          .select("*")
          .eq("business_id", business?.id ?? ""),
        supabase
          .from("purchase_orders")
          .select("*,suppliers(name)")
          .eq("business_id", business?.id ?? "")
          .order("received_at", { ascending: false })
          .limit(500),
      ]);
      if (p.error || s.error || o.error) throw new Error("Purchases could not load");
      return { products: p.data ?? [], suppliers: s.data ?? [], orders: o.data ?? [] };
    },
  });
  async function receive(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSaving(true);
    const { error } = await supabase.rpc("receive_purchase", {
      _business_id: business?.id ?? "",
      _branch_id: String(f.get("branch")),
      _supplier_id: String(f.get("supplier")),
      _items: [
        {
          product_id: String(f.get("product")),
          quantity: Number(f.get("quantity")),
          unit_cost: Number(f.get("cost")),
        },
      ],
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Goods received and accounts posted");
  }
  async function pay(id: string) {
    const amount = Number(window.prompt("Supplier payment amount"));
    if (!amount) return;
    const { error } = await supabase.rpc("pay_supplier", {
      _business_id: business?.id ?? "",
      _purchase_id: id,
      _amount: amount,
      _payment_method: "cash",
      _reference: "Cash supplier payment",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Supplier payment posted");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Purchases</h1>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-bold">Goods received</h2>
          {data?.orders.map((o) => (
            <article key={o.id} className="mt-4 rounded-lg border bg-card p-5">
              <p className="font-bold">{o.order_number}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {o.suppliers?.name} · {o.status}
              </p>
              <p className="mt-3 text-sm">
                Total {formatMoney(o.total, business?.currency)} · Due{" "}
                {formatMoney(o.total - o.paid_amount, business?.currency)}
              </p>
              {o.total > o.paid_amount && (
                <Button
                  variant="outline"
                  className="mt-4"
                  disabled={!hasAccess}
                  onClick={() => pay(o.id)}
                >
                  Pay supplier
                </Button>
              )}
            </article>
          ))}
          {!data?.orders.length && <p className="mt-5 text-muted-foreground">No purchases yet.</p>}
        </section>
        <form onSubmit={receive} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Receive goods</h2>
          <Label htmlFor="supplier">Supplier</Label>
          <select
            id="supplier"
            name="supplier"
            className="w-full rounded-md border bg-background p-2"
            required
          >
            {data?.suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Label htmlFor="product">Product</Label>
          <select
            id="product"
            name="product"
            className="w-full rounded-md border bg-background p-2"
            required
          >
            {data?.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Label htmlFor="branch">Branch</Label>
          <select id="branch" name="branch" className="w-full rounded-md border bg-background p-2">
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <Field name="quantity" label="Quantity" type="number" />
          <Field name="cost" label="Unit cost" type="number" />
          <Button
            type="submit"
            disabled={saving || !hasAccess || !data?.suppliers.length || !data.products.length}
          >
            {saving ? "Posting…" : "Receive goods"}
          </Button>
        </form>
      </div>
    </>
  );
}
