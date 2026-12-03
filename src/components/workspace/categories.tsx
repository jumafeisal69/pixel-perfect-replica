import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
export function Categories() {
  const { business, hasAccess } = useBusiness();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["categories", business?.id],
    enabled: !!business,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("business_id", business?.id ?? "")
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    if (name.length < 2) {
      toast.error("Enter a category name");
      return;
    }
    const { error } = await supabase
      .from("categories")
      .insert({ business_id: business?.id ?? "", name });
    if (error) {
      toast.error(error.message);
      return;
    }
    form.reset();
    await qc.invalidateQueries({ queryKey: ["categories"] });
    toast.success("Category added");
  }
  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="font-bold">Categories</h2>
      <div className="my-4 flex flex-wrap gap-3">
        {data.map((c) => (
          <span key={c.id} className="border-b border-primary px-2 py-1 text-sm">
            {c.name}
          </span>
        ))}
      </div>
      <form onSubmit={save} className="flex max-w-sm gap-3">
        <Input
          name="name"
          required
          minLength={2}
          maxLength={120}
          aria-label="New category name"
          placeholder="New category"
        />
        <Button type="submit" disabled={!hasAccess}>
          Add category
        </Button>
      </form>
    </section>
  );
}
