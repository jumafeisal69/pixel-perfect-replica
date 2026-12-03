import { createFileRoute } from "@tanstack/react-router";
import { Inventory } from "@/components/workspace/operations";
import { StockTools } from "@/components/workspace/stock-tools";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/inventory")({
  head: () =>
    pageHead(
      "Inventory — BiasharaPro",
      "Manage stock balances, adjustments, transfers and movement history.",
    ),
  component: Page,
});
function Page() {
  return (
    <>
      <Inventory />
      <StockTools />
    </>
  );
}
