import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "@/components/workspace/receipt";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/receipt/$id")({
  head: () => pageHead("Sales receipt — BiasharaPro", "A printable business sales receipt."),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <Receipt id={id} />;
}
