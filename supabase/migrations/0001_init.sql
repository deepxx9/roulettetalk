-- RouletteTalk: accounts, friends, leaderboards and the Daily Table.
-- Principles: deny by default (RLS on every table), no direct table access for anything that
-- can leak or be gamed, every write that matters goes through a SECURITY DEFINER function
-- that validates input, rate-limits, and recomputes scores server-side.
-- Emails live only in auth.users, which the client can never select.

create extension if not exists citext;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique
    check (username ~ '^[a-z0-9_]{3,20}$'),
  avatar smallint not null default 0 check (avatar between 0 and 31), -- index into the theme's custom avatar set
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ---------------------------------------------------------------- friends / blocks / reports
create table public.friendships (
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- one friendship per pair regardless of direction
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
alter table public.friendships enable row level security;

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.blocks enable row level security;

create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references public.profiles (id) on delete cascade,
  reported uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security; -- no client policies: write-only via function, read by moderators with the service role

-- ---------------------------------------------------------------- rounds and the Daily Table
create table public.daily_spins (
  day date primary key,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard', 'philosophical')),
  speak_time smallint not null check (speak_time in (30, 60, 120, 300)),
  prep smallint not null check (prep in (0, 10, 30)),
  twist text not null check (twist in ('straight', 'noFiller', 'opposite', 'double')),
  prompt_index smallint not null check (prompt_index between 0 and 99)
);
alter table public.daily_spins enable row level security;

create table public.rounds (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  lang text not null check (lang in ('en', 'zh', 'pa')),
  level text not null check (level in ('learner', 'conversant', 'fluent')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard', 'philosophical')),
  twist text not null check (twist in ('straight', 'noFiller', 'opposite', 'double')),
  speak_time smallint not null check (speak_time in (30, 60, 120, 300)),
  spoken real not null,
  words integer not null,
  f real not null, l real not null, c real not null, v real not null, p real not null,
  base real not null,
  total integer not null,
  daily date references public.daily_spins (day),
  created_at timestamptz not null default now()
);
create unique index rounds_one_daily on public.rounds (user_id, daily) where daily is not null;
create index rounds_lang_time on public.rounds (lang, created_at desc);
alter table public.rounds enable row level security;

-- ---------------------------------------------------------------- rate limiting
create table public.rate_limits (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (user_id, action, window_start)
);
alter table public.rate_limits enable row level security; -- no client policies

create or replace function public.hit_rate_limit(p_action text, p_max integer, p_window interval)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window));
  n integer;
begin
  insert into rate_limits (user_id, action, window_start, hits) values (auth.uid(), p_action, w, 1)
  on conflict (user_id, action, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  if n > p_max then
    raise exception 'rate_limited' using errcode = 'P0429';
  end if;
end $$;
revoke all on function public.hit_rate_limit(text, integer, interval) from public, anon, authenticated;

-- ---------------------------------------------------------------- helpers
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
revoke all on function public.is_blocked_between(uuid, uuid) from public, anon;

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from friendships
    where status = 'accepted' and ((requester = a and addressee = b) or (requester = b and addressee = a))
  );
$$;
revoke all on function public.are_friends(uuid, uuid) from public, anon, authenticated;

-- What policies may call: only ever "is this person my friend?", never about two strangers.
create or replace function public.is_friend(other uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.are_friends(other, auth.uid());
$$;
revoke all on function public.is_friend(uuid) from public, anon;
grant execute on function public.is_friend(uuid) to authenticated;

-- ---------------------------------------------------------------- RLS policies (read side)
-- Profiles: yourself and accepted friends only. Strangers are reachable only through search_users().
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_friend(id));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy friendships_select on public.friendships for select to authenticated
  using (auth.uid() in (requester, addressee));
create policy friendships_delete on public.friendships for delete to authenticated
  using (auth.uid() in (requester, addressee));
-- inserts and accepts go through functions so blocks and limits are enforced

create policy blocks_select on public.blocks for select to authenticated using (blocker = auth.uid());
create policy blocks_delete on public.blocks for delete to authenticated using (blocker = auth.uid());

create policy daily_select on public.daily_spins for select to authenticated using (day <= current_date);

create policy rounds_select on public.rounds for select to authenticated
  using (user_id = auth.uid() or public.is_friend(user_id));

-- Column privileges: profile updates may only touch username and avatar.
revoke update on public.profiles from authenticated;
grant update (username, avatar) on public.profiles to authenticated;
revoke insert, update, delete on public.rounds, public.daily_spins, public.reports, public.blocks, public.friendships from authenticated, anon;
grant delete on public.friendships, public.blocks to authenticated;
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------- RPCs
-- Prefix search from 3 characters, 30 searches a minute, usernames and avatars only.
create or replace function public.search_users(p_prefix text)
returns table (username citext, avatar smallint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare q text := lower(trim(p_prefix));
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if q !~ '^[a-z0-9_]{3,20}$' then return; end if;
  perform hit_rate_limit('search', 30, interval '1 minute');
  return query
    select pr.username, pr.avatar from profiles pr
    where pr.username like q || '%'      -- q is validated to [a-z0-9_], so no LIKE wildcards can sneak in
      and pr.id <> auth.uid()
      and not is_blocked_between(pr.id, auth.uid())
    order by pr.username limit 10;
end $$;
-- search_users is volatile in effect (it writes the rate limit), mark accordingly
alter function public.search_users(text) volatile;

create or replace function public.send_friend_request(p_username text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare target uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  perform hit_rate_limit('friend_request', 20, interval '1 hour');
  select id into target from profiles where username = lower(p_username);
  -- same error for "no such user" and "blocked" so blocks can't be probed
  if target is null or target = auth.uid() or is_blocked_between(target, auth.uid()) then
    raise exception 'cannot_request';
  end if;
  insert into friendships (requester, addressee) values (auth.uid(), target) on conflict do nothing;
end $$;

create or replace function public.accept_friend_request(p_username text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update friendships f set status = 'accepted'
  from profiles pr
  where pr.username = lower(p_username) and f.requester = pr.id and f.addressee = auth.uid() and f.status = 'pending';
end $$;

create or replace function public.block_user(p_username text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare target uuid;
begin
  select id into target from profiles where username = lower(p_username);
  if target is null or target = auth.uid() then return; end if;
  insert into blocks (blocker, blocked) values (auth.uid(), target) on conflict do nothing;
  delete from friendships where (requester = auth.uid() and addressee = target) or (requester = target and addressee = auth.uid());
end $$;

create or replace function public.report_user(p_username text, p_reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare target uuid;
begin
  perform hit_rate_limit('report', 10, interval '1 day');
  select id into target from profiles where username = lower(p_username);
  if target is null or target = auth.uid() then return; end if;
  insert into reports (reporter, reported, reason) values (auth.uid(), target, left(trim(p_reason), 500));
end $$;

-- The same spin for everyone today. Created on first request with server-side randomness.
create or replace function public.get_daily_spin()
returns public.daily_spins language plpgsql security definer set search_path = public, pg_temp as $$
declare d daily_spins; r double precision := random();
begin
  select * into d from daily_spins where day = current_date;
  if found then return d; end if;
  insert into daily_spins values (
    current_date,
    case when r < 0.4 then 'easy' when r < 0.7 then 'medium' when r < 0.9 then 'hard' else 'philosophical' end,
    (array[30, 60, 120, 300])[1 + floor(random() * 4)::int],
    (array[0, 10, 30])[1 + floor(random() * 3)::int],
    (array['straight', 'noFiller', 'opposite', 'double'])[1 + floor(random() * 4)::int],
    floor(random() * 100)::int
  ) on conflict (day) do nothing;
  select * into d from daily_spins where day = current_date;
  return d;
end $$;

-- Submit a round. The client sends the measured components; the server rejects impossible
-- values and recomputes base and total itself, so a tampered total is simply ignored.
create or replace function public.submit_round(
  p_lang text, p_level text, p_difficulty text, p_twist text, p_speak_time integer,
  p_spoken real, p_words integer, p_f real, p_l real, p_c real, p_v real, p_p real, p_daily boolean default false
) returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  tier numeric; lvl numeric; b numeric; t numeric; d daily_spins; day_ref date := null;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  perform hit_rate_limit('round', 40, interval '1 hour');
  if p_lang not in ('en', 'zh', 'pa') or p_level not in ('learner', 'conversant', 'fluent')
     or p_difficulty not in ('easy', 'medium', 'hard', 'philosophical')
     or p_twist not in ('straight', 'noFiller', 'opposite', 'double')
     or p_speak_time not in (30, 60, 120, 300) then
    raise exception 'invalid_round';
  end if;
  -- physically impossible stats
  if p_spoken is null or p_spoken < 0 or p_spoken > p_speak_time + 2
     or p_words < 0 or p_words > greatest(1, p_spoken) * 5      -- 300 words a minute is beyond any real speaker
     or least(p_f, p_l, p_c, p_v, p_p) < 0 or greatest(p_f, p_l, p_c, p_v, p_p) > 1
     or (p_words < 3 and (p_f > 0.05 or p_l > 0.2)) then
    raise exception 'invalid_round';
  end if;
  if p_daily then
    select * into d from daily_spins where day = current_date;
    if not found or d.difficulty <> p_difficulty or d.twist <> p_twist or d.speak_time <> p_speak_time then
      raise exception 'not_todays_spin';
    end if;
    day_ref := current_date;
  end if;
  tier := case p_difficulty when 'easy' then 1 when 'medium' then 2 when 'hard' then 3.5 else 8 end;
  lvl := case p_level when 'learner' then 1 when 'conversant' then 1.25 else 1.6 end;
  b := 100 * (0.25 * p_f::numeric + 0.20 * p_l::numeric + 0.25 * p_c::numeric + 0.15 * p_v::numeric + 0.15 * p_p::numeric);
  t := b * tier * lvl;
  if p_twist = 'double' then t := case when b >= 60 then t * 2 else 0 end; end if;
  insert into rounds (user_id, lang, level, difficulty, twist, speak_time, spoken, words, f, l, c, v, p, base, total, daily)
  values (auth.uid(), p_lang, p_level, p_difficulty, p_twist, p_speak_time, p_spoken, p_words, p_f, p_l, p_c, p_v, p_p, b, round(t), day_ref);
  return round(t);
exception when unique_violation then
  raise exception 'already_played_today';
end $$;

-- Names for requests you're part of (profiles RLS hides non-friends, which is what we want elsewhere).
create or replace function public.pending_requests()
returns table (username citext, avatar smallint, incoming boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select pr.username, pr.avatar, f.addressee = auth.uid()
  from friendships f join profiles pr on pr.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where f.status = 'pending' and auth.uid() in (f.requester, f.addressee);
$$;

-- Leaderboards: you and your accepted friends only, per language.
create or replace function public.leaderboard(p_lang text, p_daily boolean default false)
returns table (username citext, avatar smallint, best integer, rounds bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  select pr.username, pr.avatar, max(r.total)::int, count(*)
  from rounds r join profiles pr on pr.id = r.user_id
  where r.lang = p_lang
    and (r.user_id = auth.uid() or are_friends(r.user_id, auth.uid()))
    and (case when p_daily then r.daily = current_date else r.created_at > now() - interval '7 days' end)
  group by pr.username, pr.avatar
  order by 3 desc
  limit 50;
$$;

revoke all on function public.search_users(text), public.send_friend_request(text), public.accept_friend_request(text),
  public.block_user(text), public.report_user(text, text), public.get_daily_spin(),
  public.submit_round(text, text, text, text, integer, real, integer, real, real, real, real, real, boolean),
  public.leaderboard(text, boolean), public.pending_requests() from public, anon;
grant execute on function public.search_users(text), public.send_friend_request(text), public.accept_friend_request(text),
  public.block_user(text), public.report_user(text, text), public.get_daily_spin(),
  public.submit_round(text, text, text, text, integer, real, integer, real, real, real, real, real, boolean),
  public.leaderboard(text, boolean), public.pending_requests() to authenticated;
