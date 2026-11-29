import type { SupabaseClient, Session } from '@supabase/supabase-js';
import type { ScoreResult } from '../scoring/score';
import type { SpinResult } from '../game/reels';
import type { Lang, Level } from '../state/settings';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const onlineEnabled = !!(URL_ && KEY);

let client: Promise<SupabaseClient> | null = null;
/** Lazily loaded so players who never open Friends never download the SDK. */
export function sb(): Promise<SupabaseClient> {
  if (!onlineEnabled) return Promise.reject(new Error('Online play is not configured'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL_!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } }),
  );
  return client;
}

export async function session(): Promise<Session | null> {
  return (await (await sb()).auth.getSession()).data.session;
}

export async function signInWithEmail(email: string) {
  const { error } = await (await sb()).auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL } });
  if (error) throw error;
}

export async function signOut() {
  await (await sb()).auth.signOut();
}

export interface Profile { id: string; username: string; avatar: number }

export async function myProfile(): Promise<Profile | null> {
  const s = await session();
  if (!s) return null;
  const { data } = await (await sb()).from('profiles').select('id, username, avatar').eq('id', s.user.id).maybeSingle();
  return data as Profile | null;
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

export async function claimUsername(username: string, avatar: number) {
  const u = username.trim().toLowerCase();
  if (!USERNAME_RE.test(u)) throw new Error('Use 3 to 20 lowercase letters, numbers or underscores.');
  const s = await session();
  if (!s) throw new Error('Sign in first.');
  const { error } = await (await sb()).from('profiles').upsert({ id: s.user.id, username: u, avatar });
  if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : 'Could not save your username.');
}

/** Errors are mapped to plain messages; raw database errors are never shown. */
function friendly(e: { message?: string } | null): Error {
  const m = e?.message ?? '';
  if (m.includes('rate_limited')) return new Error('Slow down a little, then try again.');
  if (m.includes('already_played_today')) return new Error('You already played today’s table.');
  if (m.includes('not_todays_spin')) return new Error('That spin isn’t today’s table.');
  if (m.includes('cannot_request')) return new Error('Couldn’t send a request to that player.');
  return new Error('Something went wrong. Try again in a moment.');
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await (await sb()).rpc(fn, args);
  if (error) throw friendly(error);
  return data as T;
}

export const searchUsers = (prefix: string) =>
  prefix.trim().length < 3 ? Promise.resolve([]) : rpc<{ username: string; avatar: number }[]>('search_users', { p_prefix: prefix.trim().toLowerCase() });
export const sendRequest = (username: string) => rpc<void>('send_friend_request', { p_username: username });
export const acceptRequest = (username: string) => rpc<void>('accept_friend_request', { p_username: username });
export const blockUser = (username: string) => rpc<void>('block_user', { p_username: username });
export const reportUser = (username: string, reason: string) => rpc<void>('report_user', { p_username: username, p_reason: reason.slice(0, 500) });
export const leaderboard = (lang: Lang, daily = false) =>
  rpc<{ username: string; avatar: number; best: number; rounds: number }[]>('leaderboard', { p_lang: lang, p_daily: daily });
export const dailySpin = () =>
  rpc<{ day: string; difficulty: SpinResult['difficulty']; speak_time: SpinResult['time']; prep: SpinResult['prep']; twist: SpinResult['twist']; prompt_index: number }>('get_daily_spin', {});

export async function friendships() {
  const s = await session();
  if (!s) return { friends: [] as Profile[], incoming: [] as Pending[], outgoing: [] as Pending[] };
  const db = await sb();
  const me = s.user.id;
  const { data } = await db.from('friendships').select('requester, addressee').eq('status', 'accepted');
  const ids = (data ?? []).map((f) => (f.requester === me ? f.addressee : f.requester));
  const { data: profs } = ids.length ? await db.from('profiles').select('id, username, avatar').in('id', ids) : { data: [] };
  const pending = await rpc<Pending[]>('pending_requests', {});
  return { friends: (profs ?? []) as Profile[], incoming: pending.filter((p) => p.incoming), outgoing: pending.filter((p) => !p.incoming) };
}

export interface Pending { username: string; avatar: number; incoming: boolean }

export async function submitRound(spin: SpinResult, lang: Lang, level: Level, spoken: number, r: ScoreResult, daily: boolean) {
  return rpc<number>('submit_round', {
    p_lang: lang, p_level: level, p_difficulty: spin.difficulty, p_twist: spin.twist, p_speak_time: spin.time,
    p_spoken: spoken, p_words: r.stats.words, p_f: r.F, p_l: r.L, p_c: r.C, p_v: r.V, p_p: r.P, p_daily: daily,
  });
}
