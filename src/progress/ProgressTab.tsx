import { useHistory } from './history';
import { summarize } from './stats';
import ScoreChart from './ScoreChart';

function Delta({ d }: { d: number | null }) {
  if (d === null) return <span className="meter-delta">new</span>;
  if (Math.abs(d) < 2) return <span className="meter-delta">steady</span>;
  const up = d > 0;
  return (
    <span className="meter-delta">
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d={up ? 'M5 1 L9 8 H1 Z' : 'M5 9 L9 2 H1 Z'} fill="currentColor" /></svg>
      {up ? '+' : '−'}{Math.abs(d)}
    </span>
  );
}

/** The Progress tab: headline tiles, the score trend, and how each skill is moving. */
export default function ProgressTab() {
  const rounds = useHistory((s) => s.rounds);
  const s = summarize(rounds);
  if (!rounds.length) {
    return <p className="chart-empty">Your progress shows up here after your first scored round. Pull the lever!</p>;
  }
  return (
    <div className="progress">
      <div className="tiles">
        <div className="tile"><span>Rounds</span><b>{s.rounds}</b></div>
        <div className="tile"><span>Avg base, last 10</span><b>{s.avgBase}</b></div>
        <div className="tile"><span>Best round</span><b>{s.bestTotal}</b></div>
        <div className="tile"><span>Best grade</span><b>{s.bestGrade ?? '–'}</b></div>
      </div>

      <ScoreChart rounds={rounds} />

      <h3 className="progress-h">Skills, last 10 rounds</h3>
      <ul className="meters">
        {s.skills.map((k) => (
          <li key={k.k} className={s.weakest?.k === k.k ? 'is-weak' : ''}>
            <span className="meter-name">{k.name}</span>
            <span className="meter-track" aria-hidden><span style={{ '--v': k.now / 100 } as React.CSSProperties} /></span>
            <b className="meter-val" aria-label={`${k.name} ${k.now} out of 100`}>{k.now}</b>
            <Delta d={k.delta} />
          </li>
        ))}
      </ul>
      {s.weakest && (
        <p className="focus"><b>Focus next: {s.weakest.name}.</b> {s.weakest.focus}</p>
      )}
    </div>
  );
}
