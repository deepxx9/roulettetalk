import { useEffect, useState } from 'react';
import { FRAMEWORKS, FRAMEWORK_ORDER, type FrameworkId } from '../coach/frameworks';
import { sfx } from '../audio/sfx';
import { CloseMark } from './icons';
import { useStats } from '../state/stats';

/**
 * Coach's Corner: short, practical cards. Each one says whether it comes from research or from
 * experienced speakers, so nobody mistakes a pro tip for a lab result.
 */
interface Tip { title: string; body: string; src: string; research: boolean }
interface Deck { name: string; tag: string; color: string; tips: Tip[] }

const DECKS: Deck[] = [
  {
    name: 'Nerves are fuel', tag: 'Mindset', color: 'var(--chip-red)',
    tips: [
      { title: 'Call it excitement', body: 'Racing heart, sweaty hands: nerves and excitement feel the same in the body. Don’t try to calm down. Say “I’m excited” and use the energy.', src: 'Brooks, 2014', research: true },
      { title: 'They can’t see it', body: 'People notice your nerves far less than you think. Speakers who were told this gave better talks and felt calmer.', src: 'Savitsky and Gilovich, 2003', research: true },
      { title: 'One big sigh', body: 'Two quick breaths in through the nose, one long breath out through the mouth. It’s the fastest way to settle your body.', src: 'Balban et al., 2023', research: true },
      { title: 'Talking, not performing', body: 'You’re sharing an idea with someone, not putting on a show. Picture one friendly face and talk to them.', src: 'Pro tip', research: false },
    ],
  },
  {
    name: 'Buy yourself time', tag: 'Tactics', color: 'var(--amber-deep)',
    tips: [
      { title: 'Echo the question', body: 'Slowly repeat the last few words of the prompt. It buys about five seconds and sounds thoughtful.', src: 'Pro tip', research: false },
      { title: 'Lead with a verdict', body: 'Start with yes, no, or a number: “Two reasons.” You sound structured right away, and you’ve given yourself a map.', src: 'Pro tip', research: false },
      { title: 'Signpost out loud', body: '“First…”, “for example…”, “so…”. Listeners follow signposted talks much better, and the signposts keep you on track too.', src: 'Chaudron and Richards, 1986', research: true },
      { title: 'Own the gap', body: '“I haven’t done this myself, but here’s how I’d think about it.” Honest and confident beats wrong and confident.', src: 'Pro tip', research: false },
    ],
  },
  {
    name: 'Deliver with punch', tag: 'Delivery', color: 'var(--chip-teal)',
    tips: [
      { title: 'Pause instead of “um”', body: 'Fillers are how your mouth waits for your brain. Swap them for a short silence. A pause feels long to you and confident to them.', src: 'Clark and Fox Tree, 2002', research: true },
      { title: 'Learn your first line only', body: 'Don’t script the whole thing. Know your opening sentence cold; once you’re moving, it flows.', src: 'Pro tip', research: false },
      { title: 'Land it, then stop', body: 'Finish on your point and close your mouth. “So yeah… that’s it” throws away your best line.', src: 'Pro tip', research: false },
      { title: 'Cut the hedges', body: '“Maybe”, “I guess”, “sort of”: one is honest, a pile sounds unsure. Say the point plainly, then add your doubt once.', src: 'Hosman, 1989', research: true },
    ],
  },
  {
    name: 'Practise like a pro', tag: 'Training', color: 'var(--grape-light)',
    tips: [
      { title: 'Little and often', body: 'Three rounds a day beats an hour on Sunday. Spaced practice sticks far better than cramming.', src: 'Cepeda et al., 2006', research: true },
      { title: 'One focus at a time', body: 'Pick one thing to fix next round and plan it: “When I feel an um coming, I’ll pause.” Specific plans beat good intentions.', src: 'Gollwitzer, 1999', research: true },
      { title: 'Listen back', body: 'Hearing your own recording is awkward and incredibly useful. Most people sound better than they feared.', src: 'Harvey et al., 2000', research: true },
      { title: 'Say it again, shorter', body: 'Give the same talk again with less time. Repeating under pressure makes you faster and smoother. That’s what Encore is for.', src: 'Nation, 1989', research: true },
      { title: 'Mix it up', body: 'Random topics and difficulties build more flexible skill than doing the same kind of thing over and over. The reels do this for you.', src: 'Rohrer and Taylor, 2007', research: true },
    ],
  },
];

const EXAMPLES: Record<FrameworkId, { prompt: string; lines: string[] }> = {
  prep: { prompt: 'Should homework be banned?', lines: [
    'No, but it should be much shorter.',
    'Because practice only helps if you still have the energy to think.',
    'Last term our teacher cut homework to twenty minutes and our test scores went up.',
    'So keep homework, just make it short enough to do well.',
  ] },
  arc: { prompt: 'Describe your favourite place to eat.', lines: [
    'The best meal I ever had cost two dollars.',
    'A tiny noodle stall, six stools, steam everywhere, the owner shouting orders.',
    'The first night, she slid me an extra egg because I looked lost.',
    'I still go back, and I still get the egg.',
  ] },
  star: { prompt: 'Tell us about a time you solved a problem.', lines: [
    'Last summer I worked at a café that kept running out of milk.',
    'I had to stop it happening without spending more.',
    'I started a simple tally sheet by the fridge and ordered from it twice a week.',
    'We never ran out again, and waste dropped by about a third.',
  ] },
  wsn: { prompt: 'Is boredom good for you?', lines: [
    'Boredom is your brain with nothing to chew on.',
    'That’s when it starts making its own ideas, which is why so many come in the shower.',
    'So next time you’re bored, leave the phone in your pocket for five minutes and see what turns up.',
  ] },
};

export default function Coach({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<'tips' | 'plans' | 'progress'>('tips');
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="coach-scrim" onClick={onClose}>
      <section className="coach" role="dialog" aria-modal="true" aria-label="Coach's Corner" onClick={(e) => e.stopPropagation()}>
        <header className="coach-head">
          <h2 className="coach-title">Coach’s Corner</h2>
          <button className="settings-close" onClick={() => { sfx('uiClose'); onClose(); }} aria-label="Close"><CloseMark /></button>
        </header>
        <div className="coach-tabs" role="tablist">
          {(['tips', 'plans', 'progress'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'is-on' : ''} onClick={() => { sfx('cardFlick', { volume: 0.5 }); setTab(t); }}>
              {t === 'tips' ? 'Tips' : t === 'plans' ? 'Game plans' : 'Progress'}
            </button>
          ))}
        </div>
        {tab === 'tips' && (
          <div className="coach-body">
            <p className="coach-intro">Speaking is a skill, not a personality trait. It trains like a sport. Read a few, then go pull the lever.</p>
            {DECKS.map((d) => (
              <section key={d.name} className="deck">
                <h3 className="deck-title" style={{ '--c': d.color } as React.CSSProperties}><span>{d.tag}</span>{d.name}</h3>
                <ul className="deck-cards">
                  {d.tips.map((t, i) => (
                    <li key={t.title} className="tip-card" style={{ '--i': i, '--c': d.color } as React.CSSProperties}>
                      <b>{t.title}</b>
                      <p>{t.body}</p>
                      <span className={`tip-src ${t.research ? 'is-research' : ''}`}>{t.research ? `Research: ${t.src}` : t.src}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        {tab === 'plans' && (
          <div className="coach-body">
            <p className="coach-intro">A game plan is a skeleton for your answer, so your brain can spend its energy on words instead of order. The ticket suggests one; tap to swap.</p>
            {FRAMEWORK_ORDER.map((id) => {
              const f = FRAMEWORKS[id];
              const ex = EXAMPLES[id];
              return (
                <section key={id} className="plan-card">
                  <h3>{f.name}<small>{f.bestFor}</small></h3>
                  <ol className="plan-beats">
                    {f.beats.map((b, i) => (
                      <li key={i}>
                        <span className="fw-letter">{b.letter}</span>
                        <span><b>{b.name}</b><small>{b.hint}</small><q>{ex.lines[i]}</q></span>
                      </li>
                    ))}
                  </ol>
                  <p className="plan-prompt">Example prompt: “{ex.prompt}”</p>
                </section>
              );
            })}
          </div>
        )}
        {tab === 'progress' && <Progress />}
      </section>
    </div>
  );
}

function Progress() {
  const s = useStats();
  const h = s.history;
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
  const recent = avg(h.slice(-5));
  const earlier = avg(h.slice(-10, -5));
  const trend = h.length >= 10 ? recent - earlier : null;
  return (
    <div className="coach-body">
      <ul className="progress-grid">
        <li><b>{s.rounds}</b><span>rounds played</span></li>
        <li><b>{s.bestStreak}</b><span>best streak (days)</span></li>
        <li><b>{s.bestBase}</b><span>best base score</span></li>
        <li><b>{s.focusWins}</b><span>Focus targets hit</span></li>
      </ul>
      {h.length > 1 ? (
        <figure className="progress-chart">
          <figcaption>Last {h.length} base scores{trend !== null && <> · {trend >= 0 ? `up ${trend}` : `down ${-trend}`} vs the 5 before</>}</figcaption>
          <div className="progress-bars" role="img" aria-label={`Scores: ${h.join(', ')}`}>
            {h.map((v, i) => <span key={i} style={{ '--v': Math.max(0.04, v / 100), '--i': i } as React.CSSProperties}><i>{v}</i></span>)}
          </div>
        </figure>
      ) : (
        <p className="coach-intro">Play a couple of rounds and your progress chart shows up here.</p>
      )}
      <p className="coach-intro">Streaks count days you played at least one round. Miss a day and a new one starts. No guilt, no warnings.</p>
    </div>
  );
}
