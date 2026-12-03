import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/lib/business-context";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/notifications")({
  head: () =>
    pageHead(
      "Notifications — BiasharaPro",
      "Your business activity, payments and platform announcements.",
    ),
  component: Notifications,
});
function Notifications() {
  const { business, subscription } = useBusiness();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications", business?.id],
    queryFn: async () => {
      const [n, a] = await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .eq("business_id", business?.id ?? "")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("announcements")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: false }),
      ]);
      if (n.error || a.error) throw new Error("Notifications could not load");
      return { notifications: n.data ?? [], announcements: a.data ?? [] };
    },
  });
  async function read(id: string) {
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id);
    if (!error) await qc.invalidateQueries({ queryKey: ["notifications"] });
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold">Notifications</h1>
      {subscription && new Date(subscription.expires_at).getTime() - Date.now() < 7 * 86400000 && (
        <div className="mt-5 rounded-lg bg-warning p-5 text-warning-foreground">
          Your subscription expires on {new Date(subscription.expires_at).toLocaleDateString()}.
          Review your renewal options.
        </div>
      )}
      <section className="mt-6 space-y-4">
        {data?.announcements.map((a) => (
          <article key={a.id} className="rounded-lg border bg-card p-5">
            <p className="text-xs font-bold uppercase text-primary">Platform announcement</p>
            <h2 className="mt-2 font-bold">{a.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{a.message}</p>
          </article>
        ))}
        {data?.notifications.map((n) => (
          <article
            key={n.id}
            className="flex flex-wrap justify-between gap-3 rounded-lg border bg-card p-5"
          >
            <div>
              <h2 className="font-bold">{n.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{n.message}</p>
            </div>
            {!n.read_at && (
              <Button variant="outline" onClick={() => read(n.id)}>
                Mark read
              </Button>
            )}
          </article>
        ))}
        {!data?.notifications.length && !data?.announcements.length && (
          <p className="text-muted-foreground">No notifications yet.</p>
        )}
      </section>
    </>
  );
}
