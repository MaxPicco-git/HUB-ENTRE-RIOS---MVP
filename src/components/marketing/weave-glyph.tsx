import "./weave.css";

/**
 * Glifo animado del portal: la trama de 9 nodos. Un cometa recorre el camino
 * DETECTAR → DIAGNOSTICAR → CONECTAR → POTENCIAR atravesando el nodo central (el proyecto).
 * Animación 100% CSS (stroke-dashoffset), se pausa con reduced-motion.
 */
const NODES = [
  [20, 20], [50, 20], [80, 20],
  [20, 50], [50, 50], [80, 50],
  [20, 80], [50, 80], [80, 80],
] as const;

// Recorrido que siempre pasa por el centro.
const PATH = "M20 80 L50 50 L80 20 L80 50 L50 50 L20 20 L50 20 L50 50 L80 80 L50 80 L50 50 L20 50";

export function WeaveGlyph({ className = "", busy = false }: { className?: string; busy?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={`weave ${className}`} data-busy={busy} aria-hidden="true">
      <defs>
        <radialGradient id="weave-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f4ffd6" />
          <stop offset="45%" stopColor="#c5ff3b" />
          <stop offset="100%" stopColor="#c5ff3b" stopOpacity="0" />
        </radialGradient>
        <filter id="weave-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <path d={PATH} className="weave__track" />
      <path d={PATH} className="weave__comet" pathLength={100} filter="url(#weave-glow)" />
      <path d={PATH} className="weave__comet weave__comet--volt" pathLength={100} filter="url(#weave-glow)" />

      {NODES.map(([x, y], i) =>
        i === 4 ? null : <circle key={i} cx={x} cy={y} r="2.6" className="weave__node" style={{ animationDelay: `${i * 0.37}s` }} />,
      )}
      <circle cx="50" cy="50" r="15" fill="url(#weave-core)" className="weave__halo" />
      <circle cx="50" cy="50" r="5.5" className="weave__center" />
    </svg>
  );
}
