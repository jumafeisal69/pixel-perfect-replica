import { createFileRoute } from "@tanstack/react-router";
import { Support } from "@/components/workspace/management";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/support")({
  head: () => pageHead("Support — BiasharaPro", "Manage your business support."),
  component: Support,
});
