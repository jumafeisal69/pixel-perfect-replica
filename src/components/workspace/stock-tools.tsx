import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent } from "react";
import { useBusiness } from "@/lib/business-context";
import { supabase } from "@/integrations/supabase/client";
import { Field } from "@/components/workspace/records";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
export function StockTools() {
  const { business, branches, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["stock-history", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const [p, m] = await Promise.all([
        supabase
          .from("products")
          .select("id,name")
          .eq("business_id", business?.id ?? "")
          .eq("kind", "product"),
        supabase
          .from("stock_movements")
          .select("*,products(name),branches(name)")
          .eq("business_id", business?.id ?? "")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (p.error || m.error) throw new Error("Stock history could not load");
      return { products: p.data ?? [], movements: m.data ?? [] };
    },
  });
  async function transfer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.rpc("transfer_stock", {
      _business_id: business?.id ?? "",
      _from_branch: String(f.get("from")),
      _to_branch: String(f.get("to")),
      _product_id: String(f.get("product")),
      _quantity: Number(f.get("quantity")),
      _notes: String(f.get("notes")),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Stock transferred");
  }
  return (
    <section className="mt-8">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-bold">Movement history</h2>
          <div className="mt-4 overflow-auto rounded-lg border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Branch</th>
                  <th className="p-3">Movement</th>
                  <th className="p-3">Change</th>
                  <th className="p-3">Balance</th>
                </tr>
              </thead>
              <tbody>
                {data?.movements.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="p-3">{m.products?.name}</td>
                    <td className="p-3">{m.branches?.name}</td>
                    <td className="p-3">{m.movement_type}</td>
                    <td className="p-3">{m.quantity}</td>
                    <td className="p-3">{m.balance_after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <form onSubmit={transfer} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Transfer between branches</h2>
          <Label htmlFor="transferProduct">Product</Label>
          <select
            id="transferProduct"
            name="product"
            required
            className="w-full rounded-md border bg-background p-2"
          >
            {data?.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {["from", "to"].map((name) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{name === "from" ? "From branch" : "To branch"}</Label>
              <select
                id={name}
                name={name}
                required
                className="w-full rounded-md border bg-background p-2"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <Field name="quantity" label="Transfer quantity" type="number" />
          <Field name="notes" label="Reason" />
          <Button type="submit" disabled={!hasAccess || branches.length < 2}>
            Transfer stock
          </Button>
        </form>
      </div>
    </section>
  );
}
