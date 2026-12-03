import { exportExcel } from "@/lib/report-export";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness, formatMoney } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { exportCsv } from "@/components/workspace/records";
const line = z.object({
  name: z.string().optional(),
  date: z.string().optional(),
  category: z.string().optional(),
  amount: z.number(),
  transactions: z.number().optional(),
});
const schema = z.object({
  sales: z.array(line),
  expenses: z.array(line),
  branches: z.array(line),
  employees: z.array(line),
  inventory_value: z.number(),
});
export function PeriodReports() {
  const { business } = useBusiness();
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const { data, error } = useQuery({
    queryKey: ["period-reports", business?.id, from, to],
    enabled: !!business && !!from && !!to,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("period_reports", {
        _business_id: business?.id ?? "",
        _from: from,
        _to: to,
      });
      if (error) throw error;
      return schema.parse(data);
    },
  });
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">Business performance</h2>
      <div className="no-print my-5 flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="reportFrom">From</Label>
          <Input
            id="reportFrom"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reportTo">To</Label>
          <Input id="reportTo" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      {error && (
        <p className="text-sm text-destructive">
          This report requires reporting permission and a valid date range.
        </p>
      )}
      <p className="my-5 text-sm">
        Current inventory valuation:{" "}
        <strong>{formatMoney(data?.inventory_value ?? 0, business?.currency)}</strong>
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        {[
          { key: "sales", label: "Daily sales" },
          { key: "expenses", label: "Expenses by category" },
          { key: "branches", label: "Branch performance" },
          { key: "employees", label: "Employee performance" },
        ].map(({ key, label }) => {
          const rows = data?.[key as "sales" | "expenses" | "branches" | "employees"] ?? [];
          return (
            <section key={key}>
              <div className="flex justify-between gap-3">
                <h3 className="font-bold">{label}</h3>
                <Button
                  className="no-print"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    exportExcel(
                      rows.map((r) => ({ ...r })),
                      key,
                    )
                  }
                >
                  Export
                </Button>
              </div>
              <div className="mt-3 overflow-auto rounded-lg border bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-3">Name / date</th>
                      <th className="p-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr className="border-t" key={i}>
                        <td className="p-3">{r.name ?? r.date ?? r.category}</td>
                        <td className="p-3">{formatMoney(r.amount, business?.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!rows.length && (
                  <p className="p-5 text-sm text-muted-foreground">No activity for this period.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
