import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, PublicLayout } from "@/components/public-layout";
import { CTASection, FAQList } from "@/components/marketing";
import { pageHead } from "@/lib/seo";
export const Route = createFileRoute("/faq")({ head: () => pageHead("Frequently asked questions — BiasharaPro", "Answers about BiasharaPro trials, subscriptions, data, branches, payments and support."), component: FAQPage });
const items = [
  { q: "How does the 14-day trial work?", a: "Create your account and register your business to begin a 14-day trial on your chosen plan. No card is required. You can add real products, customers and transactions during the trial." },
  { q: "Is my business data private?", a: "Yes. Business records are isolated using business membership rules enforced by the database. Staff only receive the roles and branch access granted by an authorised manager." },
  { q: "What happens if my subscription expires?", a: "Your data is not deleted. Protected business operations pause after the configured grace period, and the owner is directed to renewal options. Access is restored after payment verification or an authorised extension." },
  { q: "How do manual subscription payments work?", a: "Choose your plan, submit the transaction reference and optional proof, then wait for a Super Admin to verify it. Uploading a screenshot alone never activates a subscription." },
  { q: "Are M-Pesa and other gateways automatic?", a: "Manual verification is currently the verified payment flow. M-Pesa, Airtel Money and Mixx by Yas references can be recorded, but no automatic gateway is claimed until its real integration is configured and tested." },
  { q: "Can I manage services as well as products?", a: "Yes. Services can be sold through the point of sale without affecting physical stock. Products support quantities, reorder levels and movement history." },
  { q: "Can I export reports?", a: "Reports can be exported as Excel-compatible CSV files and printed or saved as PDF using your browser." },
  { q: "Can staff have different permissions?", a: "Yes. Owners and managers can assign manager, accountant, cashier, salesperson and storekeeper responsibilities, with branch-level access." },
];
function FAQPage() { return <PublicLayout><PageIntro eyebrow="Help centre" title="A few things you may want to know." description="Clear answers about getting started, your records, your team and your subscription." /><section className="mx-auto max-w-4xl px-5 py-20 lg:px-8"><FAQList items={items} /></section><CTASection /></PublicLayout>; }
