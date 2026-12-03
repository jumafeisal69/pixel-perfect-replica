import { ProductImage } from "@/components/workspace/product-image";
import { exportExcel } from "@/lib/report-export";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, exportCsv } from "@/components/workspace/records";
import { Plus, Minus, Printer, Download } from "lucide-react";
export function POS() {
  const { business, branches, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState("");
  const { data: products = [] } = useQuery({
    queryKey: ["pos-products", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("business_id", business?.id ?? "")
        .eq("active", true)
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: customers = [] } = useQuery({
    queryKey: ["customers", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data } = await supabase
        .from("customers")
        .select("*")
        .eq("business_id", business?.id ?? "");
      return data ?? [];
    },
  });
  const subtotal = products.reduce((n, p) => n + p.selling_price * (cart[p.id] ?? 0), 0);
  async function checkout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!business) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    const { data, error } = await supabase.rpc("create_pos_sale", {
      _business_id: business.id,
      _branch_id: String(f.get("branch")),
      _customer_id: String(f.get("customer")) || "",
      _payment_method: String(f.get("method")),
      _discount: Number(f.get("discount")),
      _paid_amount: Number(f.get("paid")),
      _items: Object.entries(cart)
        .filter(([, q]) => q > 0)
        .map(([product_id, quantity]) => ({ product_id, quantity })),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setReceipt(data);
    setCart({});
    await qc.invalidateQueries();
    toast.success("Sale completed");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Point of sale</h1>
      {receipt && (
        <div className="my-4 flex items-center justify-between rounded-lg bg-success p-4 text-sm text-success-foreground">
          <span>Sale saved: {receipt.slice(0, 8)}</span>
          <Button variant="outline" asChild>
            <Link to="/app/receipt/$id" params={{ id: receipt }}>
              <Printer />
              Receipt
            </Link>
          </Button>
        </div>
      )}
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <Input
            aria-label="Search products"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products
              .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
              .map((p) => (
                <article key={p.id} className="rounded-lg border bg-card p-4">
                  <ProductImage path={p.image_url} name={p.name} />
                  <p className="mt-3 font-bold">{p.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{p.sku ?? p.kind}</p>
                  <p className="my-4 text-sm font-bold text-primary">
                    {formatMoney(p.selling_price, business?.currency)}
                  </p>
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={!hasAccess}
                    onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}
                  >
                    <Plus />
                    Add to cart
                  </Button>
                </article>
              ))}
          </div>
          {!products.length && (
            <p className="py-20 text-center text-muted-foreground">
              Add products before recording a sale.
            </p>
          )}
        </section>
        <form onSubmit={checkout} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Current sale</h2>
          {products
            .filter((p) => (cart[p.id] ?? 0) > 0)
            .map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 border-b py-3 text-sm"
              >
                <span>{p.name}</span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => setCart({ ...cart, [p.id]: Math.max(0, (cart[p.id] ?? 0) - 1) })}
                  >
                    <Minus />
                  </Button>
                  <span>{cart[p.id]}</span>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Add another ${p.name}`}
                    onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
            ))}
          <p className="flex justify-between font-bold">
            <span>Subtotal</span>
            <span>{formatMoney(subtotal, business?.currency)}</span>
          </p>
          <Label htmlFor="branch">Branch</Label>
          <select name="branch" id="branch" className="w-full rounded-md border bg-background p-2">
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <Label htmlFor="customer">Customer</Label>
          <select
            name="customer"
            id="customer"
            className="w-full rounded-md border bg-background p-2"
          >
            <option value="">Walk-in</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Label htmlFor="method">Payment method</Label>
          <select name="method" id="method" className="w-full rounded-md border bg-background p-2">
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
            <option value="mobile">Mobile money</option>
            <option value="credit">Customer credit</option>
          </select>
          <Field name="discount" label="Discount" type="number" value={0} />
          <Field name="paid" label="Deposit for credit sale" type="number" value={0} />
          <Button type="submit" className="w-full" disabled={saving || !subtotal || !hasAccess}>
            {saving ? "Completing…" : "Complete sale"}
          </Button>
        </form>
      </div>
    </>
  );
}
export function Inventory() {
  const { business, branches, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const { data: stock = [] } = useQuery({
    queryKey: ["stock", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_stock")
        .select("*,products(name),branches(name)")
        .eq("business_id", business?.id ?? "");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: products = [] } = useQuery({
    queryKey: ["inventory-products", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name")
        .eq("business_id", business?.id ?? "")
        .eq("kind", "product");
      return data ?? [];
    },
  });
  async function adjust(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.rpc("adjust_stock", {
      _business_id: business?.id ?? "",
      _branch_id: String(f.get("branch")),
      _product_id: String(f.get("product")),
      _quantity: Number(f.get("quantity")),
      _movement_type: "adjustment",
      _notes: String(f.get("notes")),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Stock updated");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Inventory</h1>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Branch</th>
                <th className="p-4">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-4 font-semibold">{s.products?.name}</td>
                  <td className="p-4">{s.branches?.name}</td>
                  <td className="p-4">
                    {s.quantity}
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        Reorder: {s.reorder_level}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!hasAccess}
                        onClick={async () => {
                          const level = Number(
                            window.prompt("Reorder level", String(s.reorder_level)),
                          );
                          if (!Number.isFinite(level) || level < 0) return;
                          const { error } = await supabase
                            .from("product_stock")
                            .update({ reorder_level: level })
                            .eq("id", s.id);
                          if (error) {
                            toast.error(error.message);
                            return;
                          }
                          await qc.invalidateQueries();
                        }}
                      >
                        Set
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!stock.length && (
            <p className="p-12 text-center text-muted-foreground">No stock recorded yet.</p>
          )}
        </section>
        <form onSubmit={adjust} className="space-y-4 rounded-lg border bg-card p-5">
          <h2 className="font-bold">Adjust stock</h2>
          <Label htmlFor="product">Product</Label>
          <select
            id="product"
            name="product"
            required
            className="w-full rounded-md border bg-background p-2"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Label htmlFor="branch">Branch</Label>
          <select
            id="branch"
            name="branch"
            required
            className="w-full rounded-md border bg-background p-2"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity change (+ or −)</Label>
            <Input id="quantity" name="quantity" type="number" required step="0.001" />
          </div>
          <Field name="notes" label="Reason" />
          <Button type="submit" disabled={!hasAccess || !products.length}>
            Save adjustment
          </Button>
        </form>
      </div>
    </>
  );
}
export function Sales() {
  const { business, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const { data: sales = [] } = useQuery({
    queryKey: ["sales", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*,customers(name),sale_items(*,products(name))")
        .eq("business_id", business?.id ?? "")
        .order("sold_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
  async function payment(id: string) {
    const amount = Number(window.prompt("Payment amount"));
    if (!amount) return;
    const { error } = await supabase.rpc("receive_customer_payment", {
      _business_id: business?.id ?? "",
      _sale_id: id,
      _amount: amount,
      _payment_method: "cash",
      _reference: "Cash payment",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Payment recorded");
  }
  async function refund(itemId: string) {
    const quantity = Number(window.prompt("Quantity to return"));
    if (!quantity) return;
    const reason = window.prompt("Return reason");
    if (!reason) return;
    const { error } = await supabase.rpc("return_sale_item", {
      _business_id: business?.id ?? "",
      _sale_item_id: itemId,
      _quantity: quantity,
      _reason: reason,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Return posted and stock restored");
  }
  return (
    <>
      <div className="flex justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Sales history</h1>
        <Button
          variant="outline"
          onClick={() =>
            exportExcel(
              sales.map((s) => ({ ...s, sale_items: undefined, customers: s.customers?.name })),
              "sales",
            )
          }
        >
          <Download />
          Export
        </Button>
      </div>
      <div className="mt-6 overflow-auto rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="p-4">Receipt</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Total</th>
              <th className="p-4">Due</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-4">
                  {s.sale_number}
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-primary">
                      Items & returns
                    </summary>
                    {s.sale_items.map((i) => (
                      <div key={i.id} className="mt-3 text-xs">
                        {i.products?.name} · {i.quantity - i.returned_quantity} remaining
                        {i.returned_quantity < i.quantity && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="ml-2"
                            disabled={!hasAccess}
                            onClick={() => refund(i.id)}
                          >
                            Return
                          </Button>
                        )}
                      </div>
                    ))}
                  </details>
                </td>
                <td className="p-4">{s.customers?.name ?? "Walk-in"}</td>
                <td className="p-4">{formatMoney(s.total, business?.currency)}</td>
                <td className="p-4">{formatMoney(s.total - s.paid_amount, business?.currency)}</td>
                <td className="p-4">
                  {s.total > s.paid_amount && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!hasAccess}
                      onClick={() => payment(s.id)}
                    >
                      Receive payment
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" aria-label="Open receipt" asChild>
                    <Link to="/app/receipt/$id" params={{ id: s.id }}>
                      <Printer />
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!sales.length && <p className="p-12 text-center text-muted-foreground">No sales yet.</p>}
      </div>
    </>
  );
}
