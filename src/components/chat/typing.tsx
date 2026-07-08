import type { Persona } from "@/lib/personas";
import { PersonaAvatar } from "@/components/site/persona-avatar";

export function TypingIndicator({ persona }: { persona: Persona }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <PersonaAvatar persona={persona} size={32} />
      <div className="rounded-2xl rounded-bl-sm bg-card/70 px-4 py-3">
        <div className="flex items-center gap-1 text-muted-foreground">
          <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-current" />
          <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-current" />
          <span className="typing-dot inline-block h-1.5 w-1.5 rounded-full bg-current" />
          <span className="ml-2 text-xs">Thinking…</span>
        </div>
      </div>
    </div>
  );
}