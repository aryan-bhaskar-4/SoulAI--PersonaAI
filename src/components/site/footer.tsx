import { Link } from "react-router-dom";
import { Sparkles, Github } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-semibold">Soul AI</span>
          </div>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            An AI operating system for mentorship. Talk to AI versions of the people you trust — anytime.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Product</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/personas" className="hover:text-foreground">Personas</Link></li>
            <li><Link to="/#features" className="hover:text-foreground">Features</Link></li>
            <li><Link to="/#how" className="hover:text-foreground">How it works</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Company</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a href="#" className="hover:text-foreground">Privacy</a></li>
            <li><a href="#" className="hover:text-foreground">Terms</a></li>
            <li><a href="#" className="inline-flex items-center gap-1.5 hover:text-foreground"><Github className="h-3.5 w-3.5" /> GitHub</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Soul AI. All rights reserved.</p>
          <p>Built for learners. Powered by streaming AI.</p>
        </div>
      </div>
    </footer>
  );
}