import type { Persona } from "@/lib/personas";
import { cn } from "@/lib/utils";

export function PersonaAvatar({
  persona,
  size = 40,
  className,
  glow = false,
}: {
  persona: Persona;
  size?: number;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        glow && "shadow-[0_0_30px_-5px_var(--tw-shadow-color)]",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: persona.gradient,
        fontSize: size * 0.36,
        // @ts-expect-error CSS var
        "--tw-shadow-color": persona.accent,
      }}
      aria-hidden
    >
      <span className="drop-shadow-sm">{persona.initials}</span>
    </div>
  );
}