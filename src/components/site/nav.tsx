import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary shadow-[0_0_20px_-4px_var(--primary)]">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Soul AI</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <Link to="/#features" className="transition-colors hover:text-foreground">Features</Link>
          <Link to="/personas" className="transition-colors hover:text-foreground">Personas</Link>
          <Link to="/#how" className="transition-colors hover:text-foreground">How it works</Link>
          <Link to="/#faq" className="transition-colors hover:text-foreground">FAQ</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/personas">Explore</Link>
          </Button>
          <Button asChild size="sm" className="bg-gradient-primary text-white shadow-[0_0_24px_-6px_var(--primary)] hover:opacity-90">
            <Link to="/chat/piyush">Start chatting</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}