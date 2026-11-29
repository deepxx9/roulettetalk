/**
 * The casino floor behind the machine: slowly turning sunburst rays, twinkling sparkles and a few
 * drifting coins. Pure CSS transforms and opacity, so it costs almost nothing; all of it stops
 * under reduced motion.
 */
const SPARKLES = [
  [8, 18, 1.0, 0], [22, 72, 0.7, 1.2], [88, 22, 0.9, 0.6], [78, 80, 1.1, 2.1], [52, 8, 0.6, 1.7],
  [14, 48, 0.5, 2.6], [92, 52, 0.6, 0.3], [36, 90, 0.8, 1.0], [66, 14, 0.5, 2.9], [4, 86, 0.7, 0.8],
] as const;
const COINS = [[12, 0, 22], [84, 3.5, 28], [30, 7, 18], [70, 10.5, 24]] as const;

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      <div className="rays" />
      {SPARKLES.map(([x, y, s, d], i) => (
        <svg key={i} className="sparkle" viewBox="0 0 20 20" style={{ left: `${x}%`, top: `${y}%`, '--s': s, animationDelay: `${d}s` } as React.CSSProperties}>
          <path d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10C6.4 8.6 9.2 5.6 10 0z" fill="#ffd23f" />
        </svg>
      ))}
      {COINS.map(([x, d, s], i) => (
        <span key={i} className="drift-coin" style={{ left: `${x}%`, animationDelay: `-${d}s`, width: s, height: s } as React.CSSProperties} />
      ))}
    </div>
  );
}
