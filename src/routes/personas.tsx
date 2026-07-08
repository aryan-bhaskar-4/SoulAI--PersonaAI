import { Link } from "react-router-dom";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Search } from "lucide-react";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { PersonaAvatar } from "@/components/site/persona-avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PERSONAS } from "@/lib/personas";

export default function PersonasPage() {
  const [q, setQ] = useState("");
  const filtered = PERSONAS.filter((p) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (
      p.name.toLowerCase().includes(s) ||
      p.role.toLowerCase().includes(s) ||
      p.expertise.some((e) => e.toLowerCase().includes(s))
    );
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <section className="border-b border-border/60 bg-hero">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            <span className="text-gradient">Meet your </span>
            <span className="text-gradient-primary">AI mentors.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Pick an expert. Ask anything. Get streaming, expert-style answers 24/7.
          </p>
          <div className="relative mt-8 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, role, or expertise…"
              className="h-12 rounded-xl border-border/70 bg-card/60 pl-10 text-base backdrop-blur"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border/60 bg-card p-10 text-center text-muted-foreground">
            No personas match "{q}".
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-card p-6 transition-colors hover:border-primary/40"
              >
                <div
                  className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-40 blur-3xl"
                  style={{ background: p.gradient }}
                />
                <div className="relative flex items-start gap-4">
                  <PersonaAvatar persona={p} size={56} />
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold">{p.name}</h3>
                    <p className="text-xs text-muted-foreground">{p.role}</p>
                  </div>
                </div>
                <p className="relative mt-4 flex-1 text-sm text-muted-foreground">{p.tagline}</p>
                <div className="relative mt-4 flex flex-wrap gap-1.5">
                  {p.expertise.slice(0, 4).map((e) => (
                    <span key={e} className="rounded-full border border-border/60 bg-background/60 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                      {e}
                    </span>
                  ))}
                </div>
                <div className="relative mt-5">
                <Button asChild className="w-full bg-gradient-primary text-white hover:opacity-90">
                  <Link to={`/chat/${p.id}`}>
                    Open chat <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <SiteFooter />
    </div>
  );
}