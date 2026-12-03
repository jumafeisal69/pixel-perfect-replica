import { ProductImage } from "@/components/workspace/product-image";
import { exportExcel } from "@/lib/report-export";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Download, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { z } from "zod";
type Kind = "products" | "customers" | "suppliers" | "branches";
type Row = {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  sku?: string | null;
  barcode?: string | null;
  category_id?: string | null;
  image_url?: string | null;
  kind?: string;
  purchase_price?: number;
  selling_price?: number;
  location?: string | null;
};
export function exportCsv(rows: Record<string, unknown>[], name: string) {
  const keys = Object.keys(rows[0] ?? {});
  const csv = [
    keys.join(","),
    ...rows.map((r) =>
      keys.map((k) => '"' + String(r[k] ?? "").replaceAll('"', '""') + '"').join(","),
    ),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
export function Records({ kind }: { kind: Kind }) {
  const { business, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const {
    data = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: [kind, business?.id],
    enabled: !!business,
    queryFn: async () => {
      if (!business) return [];
      const { data, error } = await supabase
        .from(kind)
        .select("*")
        .eq("business_id", business.id)
        .order("name")
        .limit(500);
      if (error) throw error;
      return data as Row[];
    },
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", business?.id],
    enabled: kind === "products" && !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id,name")
        .eq("business_id", business?.id ?? "");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = data.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    const f = new FormData(e.currentTarget);
    try {
      const name = z.string().trim().min(2).max(120).parse(f.get("name"));
      let result;
      if (kind === "products") {
        let imagePath = editing?.image_url ?? null;
        const image = f.get("image");
        if (image instanceof File && image.size) {
          if (
            image.size > 5 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(image.type)
          )
            throw new Error("Use JPG, PNG or WebP up to 5MB.");
          imagePath = `${business.id}/${crypto.randomUUID()}`;
          const { error } = await supabase.storage.from("business-images").upload(imagePath, image);
          if (error) throw error;
        }
        const payload = {
          business_id: business.id,
          name,
          sku: String(f.get("sku")) || null,
          barcode: String(f.get("barcode")) || null,
          category_id: String(f.get("category")) || null,
          image_url: imagePath,
          kind: String(f.get("kind")),
          purchase_price: z.coerce.number().min(0).parse(f.get("purchase_price")),
          selling_price: z.coerce.number().min(0).parse(f.get("selling_price")),
        };
        result = editing
          ? await supabase.from("products").update(payload).eq("id", editing.id)
          : await supabase.from("products").insert(payload);
      } else if (kind === "branches") {
        const payload = { business_id: business.id, name, location: String(f.get("location")) };
        result = editing
          ? await supabase.from("branches").update(payload).eq("id", editing.id)
          : await supabase.from("branches").insert(payload);
      } else {
        const payload = {
          business_id: business.id,
          name,
          phone: String(f.get("phone")) || null,
          email: String(f.get("email")) || null,
        };
        result = editing
          ? await supabase.from(kind).update(payload).eq("id", editing.id)
          : await supabase.from(kind).insert(payload);
      }
      if (result.error) throw result.error;
      setOpen(false);
      toast.success("Record saved");
      await qc.invalidateQueries({ queryKey: [kind] });
      await qc.invalidateQueries({ queryKey: ["workspace"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setSaving(false);
    }
  }
  async function remove(r: Row) {
    if (!window.confirm(`Delete ${r.name}?`)) return;
    const { error } = await supabase.from(kind).delete().eq("id", r.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: [kind] });
    toast.success("Record deleted");
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Business records
          </p>
          <h1 className="mt-2 text-3xl font-extrabold capitalize">{kind}</h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              exportExcel(
                rows.map((r) => ({ ...r })),
                kind,
              )
            }
          >
            <Download />
            Export
          </Button>
          <Button
            disabled={!hasAccess}
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus />
            Add {kind === "branches" ? "branch" : kind.slice(0, -1)}
          </Button>
        </div>
      </div>
      <div className="relative my-6 max-w-sm">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input
          aria-label="Search records"
          placeholder="Search by name…"
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">{kind === "products" ? "SKU" : "Contact / location"}</th>
              {kind === "products" && (
                <>
                  <th className="p-4">Cost</th>
                  <th className="p-4">Sell price</th>
                </>
              )}
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-4 font-semibold">
                  <div className="flex items-center gap-3">
                    {kind === "products" && <ProductImage path={r.image_url} name={r.name} />}
                    <span>{r.name}</span>
                  </div>
                </td>
                <td className="p-4 text-muted-foreground">
                  {r.sku ?? r.phone ?? r.location ?? "—"}
                </td>
                {kind === "products" && (
                  <>
                    <td className="p-4">{r.purchase_price}</td>
                    <td className="p-4">{r.selling_price}</td>
                  </>
                )}
                <td className="p-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${r.name}`}
                    disabled={!hasAccess}
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${r.name}`}
                    disabled={!hasAccess}
                    onClick={() => remove(r)}
                  >
                    <Trash2 />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className="p-12 text-center text-sm text-muted-foreground">
            {error ? "Records could not load." : isLoading ? "Loading…" : `No ${kind} yet.`}
          </p>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>
            {editing ? "Edit" : "Add"} {kind.slice(0, -1)}
          </DialogTitle>
          <DialogDescription>Enter the record details.</DialogDescription>
          <form onSubmit={save} className="space-y-4">
            <Field name="name" label="Name" value={editing?.name} />
            {kind === "products" ? (
              <>
                <Field name="sku" label="SKU" value={editing?.sku ?? ""} required={false} />
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  name="category"
                  defaultValue={editing?.category_id ?? ""}
                  className="w-full rounded-md border bg-background p-2"
                >
                  <option value="">Uncategorised</option>
                  {categories.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Field
                  name="barcode"
                  label="Barcode"
                  value={editing?.barcode ?? ""}
                  required={false}
                />
                <div className="space-y-2">
                  <Label htmlFor="image">Product image</Label>
                  <Input
                    id="image"
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </div>
                <Label htmlFor="kind">Type</Label>
                <select
                  id="kind"
                  name="kind"
                  defaultValue={editing?.kind ?? "product"}
                  className="w-full rounded-md border bg-background p-2"
                >
                  <option value="product">Product</option>
                  <option value="service">Service</option>
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    name="purchase_price"
                    label="Purchase price"
                    type="number"
                    value={editing?.purchase_price ?? 0}
                  />
                  <Field
                    name="selling_price"
                    label="Selling price"
                    type="number"
                    value={editing?.selling_price ?? 0}
                  />
                </div>
              </>
            ) : kind === "branches" ? (
              <Field
                name="location"
                label="Location"
                value={editing?.location ?? ""}
                required={false}
              />
            ) : (
              <>
                <Field name="phone" label="Phone" value={editing?.phone ?? ""} required={false} />
                <Field
                  name="email"
                  label="Email"
                  type="email"
                  value={editing?.email ?? ""}
                  required={false}
                />
              </>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save record"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Field({
  name,
  label,
  value,
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  value?: string | number | undefined;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? "0.01" : undefined}
      />
    </div>
  );
}
