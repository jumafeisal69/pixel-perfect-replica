import { createFileRoute } from "@tanstack/react-router";
import { POS } from "@/components/workspace/operations";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/pos")({
  head: () => pageHead("POS — BiasharaPro", "Manage real business transactions."),
  component: POS,
});
