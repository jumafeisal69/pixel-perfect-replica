import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Package } from "lucide-react";
export function ProductImage({ path, name }: { path: string | null | undefined; name: string }) {
  const { data: url } = useQuery({
    queryKey: ["product-image", path],
    enabled: !!path,
    staleTime: 1800000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage
        .from("business-images")
        .createSignedUrl(path, 3600);
      if (error) return null;
      return data.signedUrl;
    },
  });
  return url ? (
    <img src={url} alt={name} className="size-12 shrink-0 rounded-md object-cover" loading="lazy" />
  ) : (
    <span className="grid size-12 shrink-0 place-items-center rounded-md bg-secondary text-primary">
      <Package className="size-5" />
    </span>
  );
}
