import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Check, ChevronRight, Landmark, PackageCheck, ReceiptText, ShieldCheck, ShoppingBag, Sparkles, Store, UsersRound, WalletCards } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { CTASection, FAQList } from "@/components/marketing";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({ head: () => pageHead("BiasharaPro — Your business, beautifully organised", "Run sales, stock, customers and accounting from one secure business workspace built for Tanzania."), component: HomePage });

const faqs = [
  { q: "Can I use BiasharaPro for my type of business?", a: "Yes. BiasharaPro supports retail, wholesale, restaurants, pharmacies, fashion, electronics, salons, hardware and service businesses. Products and services live side by side." },
  { q: "What happens when my subscription expires?", a: "Your records stay safe. Protected transactions pause after the configured grace period, while you retain access to renew and contact support." },
  { q: "Does BiasharaPro support multiple branches?", a: "Yes. Growth and Business plans include branch-level stock, staff access and performance reporting." },
];

function HomePage() {
  return <PublicLayout>
    <section className="relative bg-canvas">
      <div className="absolute inset-0 texture-grid opacity-35" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 lg:grid-cols-[1.03fr_0.97fr] lg:px-8 lg:py-24">
        <div className="animate-enter">
          <div className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs font-bold text-primary shadow-sm"><Sparkles className="size-3.5" /> Built for ambitious African businesses</div>
          <h1 className="mt-7 text-balance font-display text-5xl font-extrabold leading-[1.02] tracking-[-0.055em] sm:text-6xl lg:text-7xl">Your whole business.<br /><span className="text-primary">One clear view.</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted-foreground">Sell with confidence, know your stock, understand your money, and give your team the right tools — all in one place.</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Button size="lg" className="h-12 px-6" asChild><Link to="/auth">Start your 14-day trial<ArrowRight /></Link></Button><Button size="lg" variant="outline" className="h-12 px-6" asChild><Link to="/features">Explore features<ChevronRight /></Link></Button></div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">{["No card required","Set up in minutes","Your data stays yours"].map((item) => <span key={item} className="flex items-center gap-2"><Check className="size-4 text-primary" />{item}</span>)}</div>
        </div>
        <div className="relative mx-auto w-full max-w-xl lg:mx-0">
          <div className="absolute -left-8 top-16 hidden -rotate-6 rounded-2xl bg-highlight p-4 shadow-lift sm:block"><p className="text-xs font-bold uppercase tracking-wider text-highlight-foreground">Today’s priority</p><p className="mt-1 font-display font-bold text-highlight-foreground">Know what sells.</p></div>
          <div className="relative rotate-1 rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
            <div className="flex items-center justify-between border-b pb-5"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Store /></span><div><p className="font-display text-sm font-bold">Business overview</p><p className="text-xs text-muted-foreground">Live from your records</p></div></div><span className="rounded-full bg-success px-3 py-1 text-xs font-bold text-success-foreground">Connected</span></div>
            <div className="mt-5 grid grid-cols-3 gap-3">{[{icon:ShoppingBag,label:"Sell"},{icon:PackageCheck,label:"Track"},{icon:Landmark,label:"Reconcile"}].map(({icon:Icon,label}) => <div key={label} className="rounded-2xl bg-canvas p-4 text-center"><Icon className="mx-auto size-5 text-primary" /><p className="mt-2 text-xs font-bold">{label}</p></div>)}</div>
            <div className="mt-5 rounded-2xl bg-ink p-5 text-ink-foreground"><div className="flex items-center justify-between"><p className="font-display font-bold">Every sale tells the whole story</p><BarChart3 className="text-highlight" /></div><div className="mt-5 space-y-3">{[{n:"01",label:"Sale recorded",icon:ReceiptText},{n:"02",label:"Stock updated",icon:PackageCheck},{n:"03",label:"Books balanced",icon:WalletCards}].map(({n,label,icon:Icon}) => <div key={n as string} className="flex items-center gap-3 rounded-xl bg-sidebar-accent px-4 py-3"><span className="text-xs font-bold text-highlight">{n as string}</span><Icon className="size-4 text-sidebar-foreground" /><span className="text-sm font-medium">{label as string}</span><Check className="ml-auto size-4 text-highlight" /></div>)}</div></div>
          </div>
          <div className="absolute -bottom-7 -right-3 flex rotate-3 items-center gap-3 rounded-2xl border bg-card p-4 shadow-lift sm:-right-6"><ShieldCheck className="size-8 text-primary" /><div><p className="font-display text-sm font-bold">Private by design</p><p className="text-xs text-muted-foreground">Business-level data isolation</p></div></div>
        </div>
      </div>
    </section>

    <section className="border-y bg-background py-6"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 text-sm font-semibold text-muted-foreground lg:px-8"><span>Retail</span><span>Wholesale</span><span>Hospitality</span><span>Pharmacy</span><span>Fashion</span><span>Services</span><span>Hardware</span></div></section>

    <section className="mx-auto max-w-7xl px-5 py-24 lg:px-8"><div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">One source of truth</p><h2 className="mt-4 text-balance font-display text-4xl font-extrabold tracking-[-0.04em]">Stop piecing together your business.</h2><p className="mt-5 leading-7 text-muted-foreground">Your sales, stock, people and financial records work together, so you always know where you stand.</p><Button variant="link" className="mt-5 px-0" asChild><Link to="/features">See everything you can do<ArrowRight /></Link></Button></div><div className="grid gap-4 sm:grid-cols-2">{[{icon:ReceiptText,title:"Faster selling",text:"A focused point of sale with discounts, tax, credit and clear receipts."},{icon:PackageCheck,title:"Stock you can trust",text:"Live balances, movement history, low-stock alerts and branch transfers."},{icon:UsersRound,title:"Customers, not just transactions",text:"Purchase history, credit balances and payment records in one profile."},{icon:BarChart3,title:"Decisions backed by records",text:"Real reports and traceable double-entry accounting, never demo metrics."}].map(({icon:Icon,title,text}) => <article key={title} className="rounded-2xl border bg-card p-6 shadow-sm transition-transform hover:-translate-y-1"><Icon className="size-7 text-primary" /><h3 className="mt-5 font-display text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p></article>)}</div></div></section>

    <section className="bg-secondary/55"><div className="mx-auto max-w-7xl px-5 py-24 lg:px-8"><div className="text-center"><p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">From sale to statement</p><h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-0.04em]">Three steps. No loose ends.</h2></div><div className="mt-14 grid gap-6 md:grid-cols-3">{[{n:"01",title:"Set up your business",text:"Add your details, choose a plan and invite your team with the right permissions."},{n:"02",title:"Run your day",text:"Sell, receive stock, record expenses and serve customers from any device."},{n:"03",title:"See the full picture",text:"Review profits, debts, stock and balanced financial statements whenever you need them."}].map((step) => <article key={step.n} className="relative rounded-2xl border bg-background p-7"><span className="font-display text-5xl font-extrabold text-primary/20">{step.n}</span><h3 className="mt-6 font-display text-xl font-bold">{step.title}</h3><p className="mt-3 leading-7 text-muted-foreground">{step.text}</p></article>)}</div></div></section>

    <section className="mx-auto grid max-w-5xl gap-10 px-5 py-24 lg:px-8"><div className="text-center"><p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Good to know</p><h2 className="mt-4 font-display text-4xl font-extrabold tracking-[-0.04em]">Questions, answered.</h2></div><FAQList items={faqs} /><Button variant="outline" className="mx-auto" asChild><Link to="/faq">Read all FAQs<ArrowRight /></Link></Button></section>
    <CTASection />
  </PublicLayout>;
}
