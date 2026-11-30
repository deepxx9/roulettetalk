import { useRef, useState } from 'react';
import type { RoundRecord } from './stats';

const W = 420, H = 190, PL = 30, PR = 14, PT = 14, PB = 24;
const SHOW = 20;

/**
 * Base score (0..100, before multipliers) for the last 20 rounds: one series, so no legend,
 * a recessive grid, the latest point labelled, and a crosshair tooltip on hover or arrow keys.
 */
export default function ScoreChart({ rounds }: { rounds: RoundRecord[] }) {
  const data = rounds.slice(-SHOW);
  const [active, setActive] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  if (data.length < 2) return <p className="chart-empty">Finish two rounds to see your trend here.</p>;

  const x = (i: number) => PL + (i / (data.length - 1)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - v / 100) * (H - PT - PB);
  const path = data.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.base).toFixed(1)}`).join(' ');
  const last = data.length - 1;

  const pick = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect();
    const vx = ((clientX - box.left) / box.width) * W;
    const i = Math.round(((vx - PL) / (W - PL - PR)) * (data.length - 1));
    setActive(Math.max(0, Math.min(last, i)));
  };
  const a = active !== null ? data[active] : null;

  return (
    <figure className="chart">
      <figcaption className="chart-title">Base score, last {data.length} rounds</figcaption>
      <div className="chart-plot">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0}
          aria-label={`Base score over your last ${data.length} rounds, from ${Math.round(data[0].base)} to ${Math.round(data[last].base)}. Use the arrow keys to read each round.`}
          onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            const cur = active ?? last;
            setActive(Math.max(0, Math.min(last, cur + (e.key === 'ArrowRight' ? 1 : -1))));
          }}>
          {[0, 50, 100].map((v) => (
            <g key={v} className="chart-grid">
              <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} />
              <text x={PL - 8} y={y(v)} dy="0.35em" textAnchor="end">{v}</text>
            </g>
          ))}
          {a && <line className="chart-cross" x1={x(active!)} x2={x(active!)} y1={PT} y2={H - PB} />}
          <path className="chart-line" d={path} />
          {data.map((r, i) => (
            <circle key={`${r.t}-${i}`} className={`chart-dot ${i === active ? 'is-active' : ''}`} cx={x(i)} cy={y(r.base)} r={i === active ? 6 : 4} />
          ))}
          {active === null && (
            <text className="chart-label" x={x(last)} y={y(data[last].base) - 12} textAnchor="end">{Math.round(data[last].base)}</text>
          )}
          <text className="chart-axis" x={PL} y={H - 6}>older</text>
          <text className="chart-axis" x={W - PR} y={H - 6} textAnchor="end">latest</text>
        </svg>
        {a && (
          // near the edges the tip leans inward, and flips below high points, so it stays in the panel
          <div className="chart-tip" role="status" style={{
            left: `${(x(active!) / W) * 100}%`, top: `${(y(a.base) / H) * 100}%`,
            '--tx': x(active!) / W < 0.25 ? '-12%' : x(active!) / W > 0.75 ? '-88%' : '-50%',
            // high points put the tip below instead, so it stays inside the plot
            '--ty': y(a.base) / H < 0.4 ? '16px' : 'calc(-100% - 14px)',
          } as React.CSSProperties}>
            <b>{Math.round(a.base)} base · grade {a.grade}</b>
            <span>{a.total} points, {a.difficulty}</span>
            <small>{new Date(a.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small>
          </div>
        )}
      </div>
      <details className="chart-table">
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Date</th><th>Tier</th><th>Base</th><th>Grade</th><th>Points</th></tr></thead>
          <tbody>
            {[...data].reverse().map((r, i) => (
              <tr key={`${r.t}-${i}`}><td>{new Date(r.t).toLocaleDateString()}</td><td>{r.difficulty}</td><td>{Math.round(r.base)}</td><td>{r.grade}</td><td>{r.total}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
