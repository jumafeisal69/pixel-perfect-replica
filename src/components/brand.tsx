import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Brand({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex items-center gap-2.5", className)} aria-label="BiasharaPro home">
      <span className={cn("grid size-9 place-items-center rounded-xl font-display text-lg font-extrabold", inverse ? "bg-highlight text-highlight-foreground" : "bg-primary text-primary-foreground")}>B</span>
      <span className={cn("font-display text-xl font-extrabold tracking-[-0.04em]", inverse ? "text-sidebar-foreground" : "text-foreground")}>Biashara<span className={inverse ? "text-highlight" : "text-primary"}>Pro</span></span>
    </Link>
  );
}
