import { createFileRoute } from "@tanstack/react-router";
import { Records } from "@/components/workspace/records";
import { Categories } from "@/components/workspace/categories";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/products")({
  head: () =>
    pageHead(
      "Products and services — BiasharaPro",
      "Manage products, services, categories, barcodes and private product images.",
    ),
  component: Page,
});
function Page() {
  return (
    <>
      <Records kind="products" />
      <Categories />
    </>
  );
}
