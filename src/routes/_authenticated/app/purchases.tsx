import { createFileRoute } from "@tanstack/react-router";
import { Purchases } from "@/components/workspace/purchases";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/purchases")({
  head: () => pageHead("Purchases — BiasharaPro", "Receive stock and manage supplier balances."),
  component: Purchases,
});
