
/** Isotipo Start Lab (archivo provisto por el cliente). */
export function Mark({ className }: { className?: string }) {
  return <img src="/brand/icon.png" alt="" aria-hidden="true" className={className} />;
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <img src="/brand/icon.png" alt="" aria-hidden="true" className="size-8 rounded-[7px]" />
      <span className="flex flex-col leading-none">
        <span className="text-[0.625rem] tracking-[0.24em] text-text-dim">START</span>
        <span className="text-[1.0625rem] tracking-[0.04em]">LAB</span>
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
