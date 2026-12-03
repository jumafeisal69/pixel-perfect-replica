import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/components/workspace/management";
import { PeriodReports } from "@/components/workspace/period-reports";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/_authenticated/app/reports")({
  head: () =>
    pageHead(
      "Reports — BiasharaPro",
      "Financial statements, sales and branch performance reports.",
    ),
  component: Page,
});
function Page() {
  return (
    <>
      <Reports />
      <PeriodReports />
    </>
  );
}
