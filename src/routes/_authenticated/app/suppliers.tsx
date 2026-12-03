import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/components/workspace/records";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/suppliers")({
  head: () => pageHead("Suppliers — BiasharaPro", "Manage your business suppliers."),
  component: Page,
});
function Page() {
  return <Records kind="suppliers" />;
}
