import { createFileRoute } from "@tanstack/react-router";
import { Sales } from "@/components/workspace/operations";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/sales")({
  head: () => pageHead("Sales — BiasharaPro", "Manage real business transactions."),
  component: Sales,
});
