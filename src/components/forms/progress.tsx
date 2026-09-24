export function Progress({ current, total, label, aside }: { current: number; total: number; label: string; aside?: React.ReactNode }) {
  const progress = total > 0 ? Math.min(current / total, 1) : 0;
  return (
    <div className="progress" style={{ "--progress": progress } as React.CSSProperties}>
      <div className="flow-col">
        <div className="progress__meta">
          <span>{label}</span>
          {aside}
        </div>
        <div
          className="progress__rail"
          role="progressbar"
          aria-label="Progreso"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={current}
          aria-valuetext={label}
        >
          <span className="progress__fill" />
          <span className="progress__nodes" aria-hidden="true">
            {Array.from({ length: total + 1 }, (_, i) => (
              <span key={i} data-done={i <= current} />
            ))}
          </span>
          <span className="progress__head" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
