import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const links = [
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function PublicLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="relative z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Brand />
          <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
            {links.map((link) => <Link key={link.to} to={link.to} className="text-sm font-semibold text-muted-foreground transition-colors hover:text-primary" activeProps={{ className: "text-primary" }}>{link.label}</Link>)}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Button variant="ghost" asChild><Link to={user ? "/app/dashboard" : "/auth"}>{user ? "Open workspace" : "Sign in"}</Link></Button>
            <Button asChild><Link to={user ? "/app/dashboard" : "/auth"}>{user ? "Dashboard" : "Start free"}<ArrowRight /></Link></Button>
          </div>
          <button className="grid size-10 place-items-center rounded-lg hover:bg-muted md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X /> : <Menu />}</button>
        </div>
        {open && <div className="border-t bg-background p-5 md:hidden"><nav className="flex flex-col gap-2">{links.map((link) => <Link key={link.to} to={link.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 font-semibold hover:bg-muted">{link.label}</Link>)}<Button asChild className="mt-3"><Link to={user ? "/app/dashboard" : "/auth"}>{user ? "Open workspace" : "Start free"}</Link></Button></nav></div>}
      </header>
      <main>{children}</main>
      <footer className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-8">
          <div><Brand inverse /><p className="mt-5 max-w-xs text-sm leading-6 text-sidebar-foreground/70">Clear records. Confident decisions. Built for businesses that are going places.</p></div>
          <FooterLinks title="Product" items={[["Features","/features"],["Pricing","/pricing"],["Sign in","/auth"]]} />
          <FooterLinks title="Company" items={[["About","/about"],["Contact","/contact"],["FAQ","/faq"]]} />
          <FooterLinks title="Legal" items={[["Privacy","/privacy"],["Terms","/terms"],["Support","/contact"]]} />
        </div>
        <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-sidebar-border px-5 py-6 text-xs text-sidebar-foreground/60 sm:flex-row sm:items-center sm:justify-between lg:px-8"><span>© 2026 BiasharaPro. Built for business.</span><span>Dar es Salaam, Tanzania</span></div>
      </footer>
    </div>
  );
}

function FooterLinks({ title, items }: { title: string; items: readonly (readonly [string, string])[] }) {
  return <div><h3 className="text-sm font-bold text-highlight">{title}</h3><ul className="mt-4 space-y-3">{items.map(([label,to]) => <li key={to+label}><Link to={to} className="text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground">{label}</Link></li>)}</ul></div>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <section className="border-b bg-canvas"><div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-28"><p className="text-sm font-bold uppercase tracking-[0.22em] text-primary">{eyebrow}</p><h1 className="mt-5 max-w-4xl text-balance font-display text-4xl font-extrabold tracking-[-0.045em] sm:text-6xl">{title}</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{description}</p></div></section>;
}
