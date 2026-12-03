import { createFileRoute } from "@tanstack/react-router";
import { Subscription } from "@/components/workspace/management";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/subscription")({
  head: () => pageHead("Subscription — BiasharaPro", "Manage your business subscription."),
  component: Subscription,
});
