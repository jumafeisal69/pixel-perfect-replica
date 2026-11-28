import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return <section className="px-5 py-20 lg:px-8"><div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-14 text-primary-foreground sm:px-12 lg:px-16"><div className="absolute -right-16 -top-24 size-72 rounded-full border-[48px] border-highlight/20" /><p className="text-sm font-bold uppercase tracking-[0.2em] text-highlight">Your next chapter</p><div className="relative mt-4 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"><h2 className="max-w-2xl text-balance font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl">Less time reconciling. More time building.</h2><Button variant="hero" size="lg" asChild><Link to="/auth">Start your 14-day trial<ArrowRight /></Link></Button></div></div></section>;
}

export function FAQList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return <div className="divide-y divide-border border-y">{items.map((item, index) => <div key={item.q}><button className="flex w-full items-center justify-between gap-6 py-6 text-left font-display text-lg font-bold" onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}>{item.q}{open === index ? <Minus className="shrink-0 text-primary" /> : <Plus className="shrink-0 text-primary" />}</button>{open === index && <p className="max-w-3xl pb-6 leading-7 text-muted-foreground">{item.a}</p>}</div>)}</div>;
}

export function CheckList({ items }: { items: string[] }) {
  return <ul className="space-y-3">{items.map((item) => <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><Check className="size-3" /></span>{item}</li>)}</ul>;
}
