import type { ReactNode } from "react";

/** Encabezado editorial de sección: índice técnico + título + bajada. */
export function SectionHead({
  index,
  kicker,
  title,
  lead,
  id,
  align = "left",
  className = "",
}: {
  index: string;
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  id: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <header className={`section-head ${align === "center" ? "section-head--center" : ""} ${className}`}>
      <p className="index-label" data-reveal>
        <span className="text-acid">{index}</span> · {kicker}
      </p>
      <h2 id={id} className="section-head__title font-display">
        {title}
      </h2>
      {lead ? (
        <p className="section-head__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
          {lead}
        </p>
      ) : null}
    </header>
  );
}
