import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/components/workspace/records";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/customers")({
  head: () => pageHead("Customers — BiasharaPro", "Manage your business customers."),
  component: Page,
});
function Page() {
  return <Records kind="customers" />;
}
