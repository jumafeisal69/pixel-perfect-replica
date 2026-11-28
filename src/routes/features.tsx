import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, BookOpenCheck, Boxes, Building2, FileDown, Landmark, ReceiptText, ShieldCheck, ShoppingCart, UsersRound } from "lucide-react";
import { PageIntro, PublicLayout } from "@/components/public-layout";
import { CTASection } from "@/components/marketing";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/features")({ head: () => pageHead("Features — BiasharaPro", "Explore POS, inventory, customer, supplier, accounting, reporting and multi-branch tools."), component: FeaturesPage });

const features = [
  { icon: ShoppingCart, title: "Point of Sale", text: "Fast checkout, discounts, tax, multiple payment methods, credit sales and printable receipts.", items: ["Product and service sales", "Returns and refunds", "Complete sales history"] },
  { icon: Boxes, title: "Products & inventory", text: "Know exactly what you have, where it is, and when it needs attention.", items: ["SKU and barcode support", "Stock adjustments and transfers", "Reorder levels and valuation"] },
  { icon: UsersRound, title: "Customers & suppliers", text: "Keep every relationship and balance organised without separate notebooks.", items: ["Credit and payment history", "Supplier purchases and balances", "Customer statements"] },
  { icon: Landmark, title: "Finance & accounting", text: "Every operational transaction feeds a traceable set of balanced books.", items: ["Double-entry journals", "Profit and loss", "Trial balance and balance sheet"] },
  { icon: Building2, title: "Teams & branches", text: "Give each person the right access and each branch the right focus.", items: ["Role-based permissions", "Branch stock and reporting", "Employee invitation controls"] },
  { icon: BarChart3, title: "Reports & documents", text: "Turn real activity into useful answers and professional paperwork.", items: ["Sales and inventory reports", "Printable receipts and invoices", "Excel-compatible exports"] },
];
function FeaturesPage() {
  return <PublicLayout><PageIntro eyebrow="Everything works together" title="The tools to run today — and see tomorrow." description="BiasharaPro connects your daily operations to the financial picture behind them, without adding busywork." /><section className="mx-auto grid max-w-7xl gap-5 px-5 py-20 md:grid-cols-2 lg:grid-cols-3 lg:px-8">{features.map(({icon:Icon,title,text,items}) => <article key={title} className="rounded-3xl border bg-card p-7 shadow-sm"><span className="grid size-12 place-items-center rounded-2xl bg-secondary text-secondary-foreground"><Icon /></span><h2 className="mt-6 font-display text-2xl font-bold tracking-tight">{title}</h2><p className="mt-3 leading-7 text-muted-foreground">{text}</p><ul className="mt-6 space-y-3 border-t pt-5">{items.map((item) => <li key={item} className="flex items-center gap-3 text-sm font-medium"><BookOpenCheck className="size-4 text-primary" />{item}</li>)}</ul></article>)}</section><section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8"><div className="grid gap-6 rounded-3xl bg-ink p-8 text-ink-foreground md:grid-cols-3 md:p-10">{[{icon:ShieldCheck,title:"Private by design",text:"Tenant isolation and server-enforced roles protect every business."},{icon:ReceiptText,title:"Traceable by default",text:"Stock movements and journal entries connect back to real activity."},{icon:FileDown,title:"Ready to share",text:"Export your records for your accountant, team or business files."}].map(({icon:Icon,title,text}) => <div key={title}><Icon className="text-highlight" /><h3 className="mt-4 font-display text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-sidebar-foreground/70">{text}</p></div>)}</div></section><CTASection /></PublicLayout>;
}
