import { useCallback, useEffect, useState } from 'react';
import * as net from '../net/supabase';
import { useSettings } from '../state/settings';
import { controller } from '../machine/controller';
import { leverInput } from '../machine/leverInput';
import { useSession } from '../state/session';
import { CloseMark, AvatarMark } from './icons';
import { sfx } from '../audio/sfx';

/** Avatars are colour blobs: custom, no uploads, nothing to moderate. */
const AVATARS = ['#c81f2c', '#11807f', '#e9b23b', '#2a2421', '#7a4fb5', '#3a7d2c', '#d9622b', '#2f5fb3'];
function Avatar({ n, size = 32 }: { n: number; size?: number }) {
  return <AvatarMark size={size} color={AVATARS[n % AVATARS.length]} />;
}

export default function Friends({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useSettings((s) => s.targetLang);
  const [me, setMe] = useState<net.Profile | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(0);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<{ username: string; avatar: number }[]>([]);
  const [lists, setLists] = useState<Awaited<ReturnType<typeof net.friendships>>>({ friends: [], incoming: [], outgoing: [] });
  const [board, setBoard] = useState<Awaited<ReturnType<typeof net.leaderboard>>>([]);
  const [daily, setDaily] = useState(false);
  const [msg, setMsg] = useState('');

  const refresh = useCallback(async () => {
    try {
      const s = await net.session();
      setSignedIn(!!s);
      if (!s) return;
      const p = await net.myProfile();
      setMe(p);
      if (!p) return;
      setLists(await net.friendships());
      setBoard(await net.leaderboard(lang, daily));
    } catch (e) { setMsg((e as Error).message); }
  }, [lang, daily]);

  useEffect(() => { if (open && net.onlineEnabled) refresh(); }, [open, refresh]);

  // debounced search; the server also enforces 3+ characters and a rate limit
  useEffect(() => {
    if (q.trim().length < 3) { setHits([]); return; }
    const t = setTimeout(() => net.searchUsers(q).then(setHits).catch((e) => setMsg(e.message)), 350);
    return () => clearTimeout(t);
  }, [q]);

  if (!open) return null;
  const act = (fn: () => Promise<unknown>, ok: string) => async () => {
    setMsg('');
    try { await fn(); sfx('chipStack'); setMsg(ok); refresh(); } catch (e) { setMsg((e as Error).message); }
  };

  const playDaily = async () => {
    try {
      const d = await net.dailySpin();
      controller.force({ difficulty: d.difficulty, time: d.speak_time, prep: d.prep, twist: d.twist });
      useSession.setState({ daily: true });
      onClose();
      leverInput.autoPull();
    } catch (e) { setMsg((e as Error).message); }
  };

  return (
    <div className="settings-scrim" onClick={onClose}>
      <section className="settings friends" role="dialog" aria-modal="true" aria-label="Friends" onClick={(e) => e.stopPropagation()}>
        <header className="settings-head">
          <h2>Friends</h2>
          <button className="settings-close" onClick={onClose} aria-label="Close friends"><CloseMark /></button>
        </header>

        {!net.onlineEnabled && <p className="set-note">Online play isn’t set up on this build. Add Supabase keys to .env.local (see .env.example).</p>}

        {net.onlineEnabled && !signedIn && (
          <form className="set-group" onSubmit={(e) => { e.preventDefault(); net.signInWithEmail(email).then(() => setSent(true)).catch(() => setMsg('Couldn’t send the link. Check the address.')); }}>
            <legend>Sign in</legend>
            <label className="set-row"><span className="set-label">Email, for a one-time sign-in link. Never shown to other players.</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
            </label>
            <button className="btn-go" type="submit">{sent ? 'Link sent, check your inbox' : 'Send sign-in link'}</button>
          </form>
        )}

        {signedIn && !me && (
          <form className="set-group" onSubmit={(e) => { e.preventDefault(); net.claimUsername(name, avatar).then(refresh).catch((er) => setMsg(er.message)); }}>
            <legend>Pick a username</legend>
            <input className="field" value={name} onChange={(e) => setName(e.target.value.toLowerCase())} maxLength={20} pattern="[a-z0-9_]{3,20}" required aria-label="Username" />
            <div className="seg" role="radiogroup" aria-label="Avatar chip">
              {AVATARS.map((_, i) => (
                <button type="button" key={i} role="radio" aria-checked={avatar === i} className={avatar === i ? 'is-on' : ''} onClick={() => setAvatar(i)} aria-label={`Chip ${i + 1}`}><Avatar n={i} size={26} /></button>
              ))}
            </div>
            <button className="btn-go" type="submit">Save</button>
          </form>
        )}

        {me && (
          <>
            <div className="set-group">
              <legend>Daily Table</legend>
              <p className="set-note">Everyone gets the same spin today. One go each, so it’s fair.</p>
              <button className="btn-go" onClick={playDaily}>Play today’s table</button>
            </div>

            <div className="set-group">
              <legend>Leaderboard</legend>
              <div className="seg">
                <button className={!daily ? 'is-on' : ''} onClick={() => setDaily(false)}>This week</button>
                <button className={daily ? 'is-on' : ''} onClick={() => setDaily(true)}>Today’s table</button>
              </div>
              <ol className="board">
                {board.map((b) => (
                  <li key={b.username} className={b.username === me.username ? 'is-me' : ''}><Avatar n={b.avatar} size={24} /><span>{b.username}</span><b>{b.best}</b></li>
                ))}
                {!board.length && <li className="board-empty">No rounds yet. Pull the lever.</li>}
              </ol>
            </div>

            <div className="set-group">
              <legend>Find friends</legend>
              <input className="field" placeholder="Type 3 or more letters of a username" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search usernames" />
              <ul className="people">
                {hits.map((h) => (
                  <li key={h.username}><Avatar n={h.avatar} /><span>{h.username}</span>
                    <button className="btn-small" onClick={act(() => net.sendRequest(h.username), `Request sent to ${h.username}`)}>Add</button>
                  </li>
                ))}
              </ul>
            </div>

            {lists.incoming.length > 0 && (
              <div className="set-group">
                <legend>Requests</legend>
                <ul className="people">
                  {lists.incoming.map((p) => (
                    <li key={p.username}><Avatar n={p.avatar} /><span>{p.username}</span>
                      <button className="btn-small" onClick={act(() => net.acceptRequest(p.username), `You and ${p.username} are friends`)}>Accept</button>
                      <button className="btn-small is-quiet" onClick={act(() => net.blockUser(p.username), `Blocked ${p.username}`)}>Block</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="set-group">
              <legend>Your friends</legend>
              <ul className="people">
                {lists.friends.map((p) => (
                  <li key={p.username}><Avatar n={p.avatar} /><span>{p.username}</span>
                    <button className="btn-small is-quiet" onClick={act(() => net.blockUser(p.username), `Blocked ${p.username}`)}>Block</button>
                    <button className="btn-small is-quiet" onClick={act(() => net.reportUser(p.username, window.prompt('What happened? (500 characters max)') ?? ''), 'Report sent. Thanks.')}>Report</button>
                  </li>
                ))}
                {!lists.friends.length && <li className="board-empty">No friends yet. Search for someone above.</li>}
                {lists.outgoing.map((p) => <li key={p.username} className="is-pending"><Avatar n={p.avatar} /><span>{p.username}</span><small>waiting</small></li>)}
              </ul>
            </div>
            <button className="btn-quiet" onClick={() => net.signOut().then(() => { setMe(null); setSignedIn(false); })}>Sign out</button>
          </>
        )}
        {msg && <p className="friends-msg" role="status">{msg}</p>}
      </section>
    </div>
  );
}
