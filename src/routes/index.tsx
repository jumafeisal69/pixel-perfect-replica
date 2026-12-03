import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Landmark,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { CTASection, FAQList } from "@/components/marketing";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import storePhoto from "@/assets/biasharapro-store.png.asset.json";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "BiasharaPro — Your business, beautifully organised",
      "Run sales, stock, customers and accounting from one secure business workspace built for Tanzania.",
    ),
  component: HomePage,
});

const faqs = [
  {
    q: "Can I use BiasharaPro for my type of business?",
    a: "Yes. BiasharaPro supports retail, wholesale, restaurants, pharmacies, fashion, electronics, salons, hardware and service businesses. Products and services live side by side.",
  },
  {
    q: "What happens when my subscription expires?",
    a: "Your records stay safe. Protected transactions pause after the configured grace period, while you retain access to renew and contact support.",
  },
  {
    q: "Does BiasharaPro support multiple branches?",
    a: "Yes. Growth and Business plans include branch-level stock, staff access and performance reporting.",
  },
];

function HomePage() {
  return (
    <PublicLayout>
      <section className="relative min-h-[620px] bg-ink text-ink-foreground">
        <img
          src={storePhoto.url}
          alt="A Tanzanian shop owner managing her store at the checkout"
          className="absolute inset-0 size-full object-cover object-right"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-ink/65 lg:bg-ink/35" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28">
          <div className="max-w-xl animate-enter">
            <p className="text-sm font-bold uppercase text-highlight">Business, with clarity</p>
            <h1 className="mt-5 font-display text-5xl font-extrabold sm:text-6xl">BiasharaPro</h1>
            <p className="mt-5 max-w-lg font-display text-3xl font-bold leading-tight">
              Your whole business.
              <br />
              One clear view.
            </p>
            <p className="mt-6 max-w-md text-lg leading-8">
              Sales, stock, customers and accounting — connected in one secure workspace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="hero" size="lg" asChild>
                <Link to="/auth">
                  Start your 14-day trial
                  <ArrowRight />
                </Link>
              </Button>
              <Button variant="secondary" size="lg" asChild>
                <Link to="/features">
                  Explore features
                  <ChevronRight />
                </Link>
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap gap-5 text-sm">
              {["No card required", "Your data stays yours"].map((item) => (
                <span className="flex items-center gap-2" key={item}>
                  <Check className="size-4 text-highlight" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y bg-background py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 text-sm font-semibold text-muted-foreground lg:px-8">
          <span>Retail</span>
          <span>Wholesale</span>
          <span>Hospitality</span>
          <span>Pharmacy</span>
          <span>Fashion</span>
          <span>Services</span>
          <span>Hardware</span>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
              One source of truth
            </p>
            <h2 className="mt-4 text-balance font-display text-4xl font-extrabold tracking-[-0.04em]">
              Stop piecing together your business.
            </h2>
            <p className="mt-5 leading-7 text-muted-foreground">
              Your sales, stock, people and financial records work together, so you always know
              where you stand.
            </p>
            <Button variant="link" className="mt-5 px-0" asChild>
              <Link to="/features">
                See everything you can do
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: ReceiptText,
                title: "Faster selling",
                text: "A focused point of sale with discounts, tax, credit and clear receipts.",
              },
              {
                icon: PackageCheck,
                title: "Stock you can trust",
                text: "Live balances, movement history, low-stock alerts and branch transfers.",
              },
              {
                icon: UsersRound,
                title: "Customers, not just transactions",
                text: "Purchase history, credit balances and payment records in one profile.",
              },
              {
                icon: BarChart3,
                title: "Decisions backed by records",
                text: "Real reports and traceable double-entry accounting, never demo metrics.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-2xl border bg-card p-6 shadow-sm transition-transform hover:-translate-y-1"
              >
                <Icon className="size-7 text-primary" />
                <h3 className="mt-5 font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-secondary/55">
        <div className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
              From sale to statement
            </p>
            <h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-0.04em]">
              Three steps. No loose ends.
            </h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Set up your business",
                text: "Add your details, choose a plan and invite your team with the right permissions.",
              },
              {
                n: "02",
                title: "Run your day",
                text: "Sell, receive stock, record expenses and serve customers from any device.",
              },
              {
                n: "03",
                title: "See the full picture",
                text: "Review profits, debts, stock and balanced financial statements whenever you need them.",
              },
            ].map((step) => (
              <article key={step.n} className="relative rounded-2xl border bg-background p-7">
                <span className="font-display text-5xl font-extrabold text-primary/20">
                  {step.n}
                </span>
                <h3 className="mt-6 font-display text-xl font-bold">{step.title}</h3>
                <p className="mt-3 leading-7 text-muted-foreground">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-10 px-5 py-24 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Good to know</p>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-0.04em]">
            Questions, answered.
          </h2>
        </div>
        <FAQList items={faqs} />
        <Button variant="outline" className="mx-auto" asChild>
          <Link to="/faq">
            Read all FAQs
            <ArrowRight />
          </Link>
        </Button>
      </section>
      <CTASection />
    </PublicLayout>
  );
}
