import { useEffect, useState, type ReactNode } from 'react';
import { useSettings, DEFAULT_SETTINGS, type Lang, type Level, type ModelPref, type ReducedMotionPref } from '../state/settings';
import { THEMES } from '../themes';
import { DIFFICULTIES, LABELS, PREP_TIMES, SPEAK_TIMES, TWISTS, type Difficulty } from '../game/reels';
import { Recorder } from '../speech/recorder';
import { MODELS } from '../speech/whisper';
import { sfx } from '../audio/sfx';
import { CloseMark } from './icons';
import { FRAMEWORKS, FRAMEWORK_ORDER, type FrameworkId } from '../coach/frameworks';

const LANGS: { v: Lang; label: string }[] = [
  { v: 'en', label: 'English' },
  { v: 'zh', label: 'Mandarin 中文' },
  { v: 'pa', label: 'Punjabi ਪੰਜਾਬੀ' },
];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="set-group">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="set-row set-toggle">
      <span className="set-label">{label}{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => { sfx('uiToggle'); onChange(e.target.checked); }} />
      <span className="switch" aria-hidden />
    </label>
  );
}

function Slider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="set-row set-slider">
      <span className="set-label">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{format ? format(value) : value}</output>
    </label>
  );
}

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="set-row set-choice" role="radiogroup" aria-label={label}>
      <span className="set-label">{label}</span>
      <div className="seg">
        {options.map((o) => (
          <button key={String(o.v)} role="radio" aria-checked={o.v === value} className={o.v === value ? 'is-on' : ''} onClick={() => { sfx('uiClick'); onChange(o.v); }}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Checks<T extends string | number>({ label, items, state, onChange, names }: { label: string; items: readonly T[]; state: Record<T, boolean>; onChange: (s: Record<T, boolean>) => void; names: Record<T, string> }) {
  return (
    <div className="set-row set-checks" role="group" aria-label={label}>
      <span className="set-label">{label}</span>
      <div className="seg is-multi">
        {items.map((it) => (
          <button key={String(it)} aria-pressed={state[it]} className={state[it] ? 'is-on' : ''}
            onClick={() => {
              const next = { ...state, [it]: !state[it] };
              if (!Object.values(next).some(Boolean)) return; // keep at least one on
              sfx('uiToggle');
              onChange(next);
            }}>
            {names[it]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useSettings();
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  useEffect(() => { if (open) Recorder.devices().then(setMics); }, [open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, onClose]);
  if (!open) return null;
  const themes = Object.values(THEMES);
  const activeTheme = THEMES[s.theme] ? s.theme : themes[0].id;
  // radio pattern: arrow keys move the selection and focus between theme cards
  const themeKeys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const group = e.currentTarget;
    const i = themes.findIndex((t) => t.id === activeTheme);
    const next = themes[(i + step + themes.length) % themes.length];
    sfx('uiClick');
    s.set({ theme: next.id });
    requestAnimationFrame(() => group.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus());
  };
  const pct = (v: number) => `${Math.round(v * 100)}`;
  const totalW = s.difficultyWeights.reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="settings-scrim" onClick={onClose}>
      <section className="settings" role="dialog" aria-modal="true" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
        <header className="settings-head">
          <h2>Settings</h2>
          <button className="settings-close" onClick={() => { sfx('uiClose'); onClose(); }} aria-label="Close settings"><CloseMark /></button>
        </header>

        <Group title="Machine">
          <span className="set-label" id="theme-label">Theme</span>
          <div className="set-row theme-pick" role="radiogroup" aria-labelledby="theme-label" onKeyDown={themeKeys}>
            {themes.map((t) => (
              <button key={t.id} role="radio" aria-checked={t.id === activeTheme} tabIndex={t.id === activeTheme ? 0 : -1}
                className={`theme-card ${t.id === activeTheme ? 'is-on' : ''}`}
                onClick={() => { sfx('uiClick'); s.set({ theme: t.id }); }}>
                <span className="theme-swatch" aria-hidden>
                  {t.swatch.map((c, i) => <i key={i} style={{ background: c }} />)}
                </span>
                <span className="theme-name">{t.name}</span>
                <small className="theme-blurb">{t.blurb}</small>
              </button>
            ))}
          </div>
        </Group>

        <Group title="Odds">
          {DIFFICULTIES.map((d, i) => (
            <Slider key={d} label={`${LABELS.difficulty[d]} weight`} value={s.difficultyWeights[i]} min={0} max={100} step={5}
              onChange={(v) => { const w = [...s.difficultyWeights] as typeof s.difficultyWeights; w[i] = v; s.set({ difficultyWeights: w }); }}
              format={(v) => `${Math.round((v / totalW) * 100)}%`} />
          ))}
          <Checks label="Tiers on the reel" items={DIFFICULTIES} state={s.tiersEnabled} names={LABELS.difficulty as Record<Difficulty, string>} onChange={(v) => s.set({ tiersEnabled: v })} />
          <Checks label="Speaking times" items={SPEAK_TIMES} state={s.timesEnabled} names={LABELS.time} onChange={(v) => s.set({ timesEnabled: v })} />
          <Checks label="Prep times" items={PREP_TIMES} state={s.prepEnabled} names={LABELS.prep} onChange={(v) => s.set({ prepEnabled: v })} />
          <Checks label="Twists" items={TWISTS} state={s.twistsEnabled} names={LABELS.twist} onChange={(v) => s.set({ twistsEnabled: v })} />
        </Group>

        <Group title="Language">
          <Choice label="I speak" value={s.nativeLang} options={LANGS} onChange={(v) => s.set({ nativeLang: v })} />
          <Choice label="I'm practising" value={s.targetLang} options={LANGS} onChange={(v) => s.set({ targetLang: v })} />
          <Choice<Level> label="Level" value={s.level} onChange={(v) => s.set({ level: v })} options={[
            { v: 'learner', label: 'Learner' }, { v: 'conversant', label: 'Conversant' }, { v: 'fluent', label: 'Fluent ×1.6' },
          ]} />
          <Slider label="Target pace, low (English)" value={s.paceMin} min={90} max={170} step={5} onChange={(v) => s.set({ paceMin: Math.min(v, s.paceMax - 10) })} format={(v) => `${v} wpm`} />
          <Slider label="Target pace, high (English)" value={s.paceMax} min={110} max={200} step={5} onChange={(v) => s.set({ paceMax: Math.max(v, s.paceMin + 10) })} format={(v) => `${v} wpm`} />
        </Group>

        <Group title="Sound">
          <Toggle label="Mute everything" checked={s.muted} onChange={(v) => s.set({ muted: v })} />
          <Slider label="Effects" value={s.sfxVolume} min={0} max={1} step={0.05} onChange={(v) => s.set({ sfxVolume: v })} format={pct} />
          <Slider label="Music" value={s.musicVolume} min={0} max={1} step={0.05} onChange={(v) => s.set({ musicVolume: v })} format={pct} />
          <Slider label="Room ambience" value={s.ambienceVolume} min={0} max={1} step={0.05} onChange={(v) => s.set({ ambienceVolume: v })} format={pct} />
        </Group>

        <Group title="Coaching">
          <Choice<'auto' | FrameworkId> label="Speech framework" value={s.framework} onChange={(v) => s.set({ framework: v })} options={[
            { v: 'auto', label: 'Match the prompt' }, ...FRAMEWORK_ORDER.map((id) => ({ v: id, label: FRAMEWORKS[id].name })),
          ]} />
          <Toggle label="Beat guide" hint="Lights up the framework step you should be on while the clock runs" checked={s.beatGuide} onChange={(v) => s.set({ beatGuide: v })} />
          <Toggle label="Showtime countdown" hint="3, 2, 1, go before you speak" checked={s.showtime} onChange={(v) => s.set({ showtime: v })} />
          <Toggle label="Warm-up breath button" hint="An 8 second calming breath before you start" checked={s.warmup} onChange={(v) => s.set({ warmup: v })} />
          <Toggle label="Instant replay" hint="Hear your own answer after scoring. Stays on this device and is deleted when the ticket closes." checked={s.replay} onChange={(v) => s.set({ replay: v })} />
        </Group>

        <Group title="Motion and feel">
          <Choice<ReducedMotionPref> label="Reduced motion" value={s.reducedMotion} onChange={(v) => s.set({ reducedMotion: v })} options={[
            { v: 'system', label: 'Follow device' }, { v: 'on', label: 'On' }, { v: 'off', label: 'Off' },
          ]} />
          <Slider label="Motion intensity" value={s.motionIntensity} min={0.25} max={1.5} step={0.05} onChange={(v) => s.set({ motionIntensity: v })} format={(v) => `${Math.round(v * 100)}%`} />
          <Toggle label="Haptics" hint="Vibration on supported phones" checked={s.haptics} onChange={(v) => s.set({ haptics: v })} />
          <Toggle label="Intro cutscene" hint="Plays once per visit. Skipped when reduced motion is on." checked={s.introCutscene} onChange={(v) => s.set({ introCutscene: v })} />
        </Group>

        <Group title="Listening">
          <div className="set-row">
            <span className="set-label">Microphone</span>
            <select value={s.micDeviceId} onChange={(e) => s.set({ micDeviceId: e.target.value })}>
              <option value="">Default microphone</option>
              {mics.map((m, i) => <option key={m.deviceId || i} value={m.deviceId}>{m.label || `Microphone ${i + 1}`}</option>)}
            </select>
          </div>
          <Choice<ModelPref> label="Speech model" value={s.whisperModel} onChange={(v) => s.set({ whisperModel: v })} options={[
            { v: 'auto', label: 'Auto' }, { v: 'tiny', label: `Tiny ${MODELS.tiny.size}` }, { v: 'base', label: `Base ${MODELS.base.size}` }, { v: 'small', label: `Small ${MODELS.small.size}` },
          ]} />
          <p className="set-note">Your voice is transcribed on this device. Audio is never uploaded. The model downloads once and is cached.</p>
        </Group>

        <footer className="settings-foot">
          <button className="btn-quiet" onClick={() => { sfx('uiClick'); s.set({ ...DEFAULT_SETTINGS }); }}>Reset to defaults</button>
          <a className="credits-link" href="https://github.com/deepxx9/roulettetalk/blob/main/CREDITS.md" target="_blank" rel="noreferrer">Sound and font credits</a>
        </footer>
      </section>
    </div>
  );
}
