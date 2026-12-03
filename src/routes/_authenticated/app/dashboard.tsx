import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, ArrowUpRight, Wallet, Package, Receipt } from "lucide-react";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { getDashboard } from "@/lib/workspace.functions";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
export const Route = createFileRoute("/_authenticated/app/dashboard")({
  head: () =>
    pageHead(
      "Business overview — BiasharaPro",
      "Your real sales, expenses, profit, debt and inventory overview.",
    ),
  component: Dashboard,
});
function Dashboard() {
  const { business } = useBusiness();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", business?.id],
    enabled: !!business,
    queryFn: () => getDashboard({ data: { businessId: business?.id ?? "" } }),
  });
  const money = (n: number) => formatMoney(n, business?.currency);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            The big picture
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">Business overview</h1>
          <p className="mt-2 text-sm text-muted-foreground">Last 30 days · {business?.name}</p>
        </div>
        <Button asChild>
          <Link to="/app/pos">
            <ShoppingCart />
            New sale
          </Link>
        </Button>
      </div>
      {error && <p className="mt-5 text-destructive">Could not load dashboard data.</p>}
      <div className="my-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total sales", value: data?.totalSales ?? 0, icon: Receipt },
          { label: "Expenses", value: data?.totalExpenses ?? 0, icon: Wallet },
          { label: "Net profit", value: data?.netProfit ?? 0, icon: ArrowUpRight },
          { label: "Customer debts", value: data?.outstandingDebts ?? 0, icon: Wallet },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-lg border bg-card p-5">
            <div className="flex justify-between text-muted-foreground">
              <span className="text-sm">{label}</span>
              <Icon className="size-5 text-primary" />
            </div>
            <p className="mt-4 break-words text-2xl font-extrabold">
              {isLoading ? "…" : money(value)}
            </p>
          </article>
        ))}
      </div>
      <section className="mb-8">
        <h2 className="mb-4 font-bold">Sales this week</h2>
        <div className="h-64 rounded-lg border bg-card p-5">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.chart ?? []}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="var(--muted-foreground)" />
              <YAxis stroke="var(--muted-foreground)" />
              <Tooltip formatter={(value) => money(Number(value))} />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="var(--primary)"
                fill="var(--secondary)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-bold">Recent sales</h2>
          <div className="mt-4 overflow-auto rounded-lg border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-4">Receipt</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Total</th>
                </tr>
              </thead>
              <tbody>
                {data?.recentSales.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="p-4">{s.sale_number}</td>
                    <td className="p-4">{s.customers?.name ?? "Walk-in"}</td>
                    <td className="p-4 font-semibold">{money(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data?.recentSales.length && (
              <p className="p-12 text-center text-muted-foreground">No sales recorded yet.</p>
            )}
          </div>
        </section>
        <section>
          <h2 className="font-bold">Stock needing attention</h2>
          <div className="mt-4 rounded-lg border bg-card p-5">
            {data?.lowStock.length ? (
              data.lowStock.map((s) => (
                <div className="flex justify-between border-b py-3 text-sm" key={s.id}>
                  <span>{s.products?.name}</span>
                  <span className="font-bold text-warning-foreground">{s.quantity} left</span>
                </div>
              ))
            ) : (
              <div className="py-7 text-center">
                <Package className="mx-auto text-primary" />
                <p className="mt-3 text-sm text-muted-foreground">No low-stock alerts.</p>
              </div>
            )}
          </div>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/app/inventory">View inventory</Link>
          </Button>
        </section>
      </div>
    </>
  );
}
