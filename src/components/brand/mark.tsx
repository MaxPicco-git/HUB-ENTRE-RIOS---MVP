import type { SVGProps } from "react";

/**
 * Glifo "Entramado": nueve nodos, dos trazas que se cruzan y el proyecto en el centro.
 */
export function Mark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className} {...props}>
      <path d="M5 5 L16 16 L27 5 M5 27 L16 16 L27 27" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.4" />
      <path d="M5 16 H27 M16 5 V27" stroke="currentColor" strokeOpacity=".2" strokeWidth="1.4" />
      {[5, 16, 27].flatMap((x) =>
        [5, 16, 27].map((y) =>
          x === 16 && y === 16 ? null : <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill="currentColor" />,
        ),
      )}
      <circle cx="16" cy="16" r="4.2" fill="var(--color-acid)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <Mark className="size-7 text-text" />
      <span className="flex flex-col leading-none">
        <span className="text-[1.0625rem] tracking-[0.02em]">HUB</span>
        <span className="text-[0.625rem] tracking-[0.22em] text-text-dim">ENTRE RÍOS</span>
      </span>
    </span>
  );
}

export function Arrow({ className, direction = "right" }: { className?: string; direction?: "right" | "up-right" | "down" | "left" }) {
  const rotate = { right: 0, "up-right": -45, down: 90, left: 180 }[direction];
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className} style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path d="m3 8.5 3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
