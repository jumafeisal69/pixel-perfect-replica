import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
export function Receipt({ id }: { id: string }) {
  const { business } = useBusiness();
  const { data: sale } = useQuery({
    queryKey: ["receipt", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales")
        .select("*,customers(name),sale_items(*,products(name))")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });
  if (!sale) return <p>Loading receipt…</p>;
  return (
    <article className="print-sheet mx-auto max-w-2xl rounded-lg border bg-card p-7">
      <div className="no-print mb-6 flex justify-end">
        <Button variant="outline" onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </Button>
      </div>
      <p className="font-display text-2xl font-extrabold">{business?.name}</p>
      <p className="mt-2 text-sm text-muted-foreground">Sales receipt · {sale.sale_number}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {new Date(sale.sold_at).toLocaleString()} · {sale.customers?.name ?? "Walk-in customer"}
      </p>
      <table className="mt-7 w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="py-3">Item</th>
            <th>Qty</th>
            <th className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {sale.sale_items.map((i) => (
            <tr key={i.id} className="border-b">
              <td className="py-3">{i.products?.name}</td>
              <td>{i.quantity}</td>
              <td className="text-right">{formatMoney(i.line_total, business?.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ml-auto mt-5 max-w-xs space-y-2 text-sm">
        {[
          ["Subtotal", sale.subtotal],
          ["Discount", sale.discount],
          ["Tax", sale.tax],
          ["Total", sale.total],
          ["Paid", sale.paid_amount],
          ["Balance due", sale.total - sale.paid_amount],
        ].map(([label, amount]) => (
          <div key={String(label)} className="flex justify-between">
            <dt>{String(label)}</dt>
            <dd className="font-bold">{formatMoney(Number(amount), business?.currency)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 border-t pt-5 text-center text-xs text-muted-foreground">
        Thank you for your business · BiasharaPro
      </p>
    </article>
  );
}
