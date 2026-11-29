-- Attack-style checks. Each block prints PASS or raises.
\set ON_ERROR_STOP on
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a','alice@example.com'),
 ('00000000-0000-0000-0000-00000000000b','bob@example.com'),
 ('00000000-0000-0000-0000-00000000000c','carol@example.com');

create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', u, false) $$;
set role authenticated;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into profiles (id, username) values ('00000000-0000-0000-0000-00000000000a', 'alice');
-- cannot create a profile for someone else
do $$ begin
  insert into profiles (id, username) values ('00000000-0000-0000-0000-00000000000b', 'mallory');
  raise exception 'FAIL: inserted profile for another user';
exception when insufficient_privilege or check_violation then raise notice 'PASS profile insert scoped to self'; end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into profiles (id, username) values ('00000000-0000-0000-0000-00000000000b', 'bob');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into profiles (id, username) values ('00000000-0000-0000-0000-00000000000c', 'carol');
-- bad usernames rejected
do $$ begin
  update profiles set username = 'Robert''); drop table x;--' where id = auth.uid();
  raise exception 'FAIL: bad username accepted';
exception when check_violation then raise notice 'PASS username format enforced'; end $$;

-- strangers are invisible by direct select, visible only via search, and never with emails
do $$ begin
  if (select count(*) from profiles) <> 1 then raise exception 'FAIL: can see strangers'; end if;
  raise notice 'PASS strangers hidden from profiles table';
end $$;
do $$ declare n int; begin
  select count(*) into n from search_users('al');
  if n <> 0 then raise exception 'FAIL: 2-char search returned rows'; end if;
  select count(*) into n from search_users('ali');
  if n <> 1 then raise exception 'FAIL: prefix search'; end if;
  select count(*) into n from search_users('a%_');
  if n <> 0 then raise exception 'FAIL: wildcard search'; end if;
  raise notice 'PASS search: 3+ chars, prefix only, no wildcards';
end $$;
do $$ begin
  perform * from auth.users;
  raise exception 'FAIL: auth.users readable';
exception when insufficient_privilege then raise notice 'PASS emails not readable'; end $$;

-- friend requests: must be accepted by the addressee, not the requester
select send_friend_request('alice');
do $$ begin
  perform accept_friend_request('alice'); -- carol tries to accept her own request
  if exists (select 1 from friendships where status = 'accepted') then raise exception 'FAIL: requester accepted own request'; end if;
  raise notice 'PASS requester cannot self-accept';
end $$;
do $$ begin
  insert into friendships values ('00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000b','accepted');
  raise exception 'FAIL: direct friendship insert';
exception when insufficient_privilege then raise notice 'PASS no direct friendship inserts'; end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select accept_friend_request('carol');
do $$ begin
  if (select count(*) from profiles) <> 2 then raise exception 'FAIL: friend not visible'; end if;
  raise notice 'PASS accepted friend visible';
end $$;

-- blocking hides you from search and ends the friendship
select block_user('carol');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
do $$ declare n int; begin
  select count(*) into n from search_users('ali');
  if n <> 0 then raise exception 'FAIL: blocked user still searchable'; end if;
  begin perform send_friend_request('alice'); raise exception 'FAIL: request through block';
  exception when raise_exception then if sqlerrm <> 'cannot_request' then raise; end if; end;
  raise notice 'PASS block hides and prevents requests';
end $$;

-- rounds: tampered totals are recomputed; impossible stats rejected
do $$ declare t int; begin
  t := submit_round('en','learner','easy','straight',60, 60, 140, 0.9,0.8,0.7,0.6,0.9, false);
  if t <> round(100*(0.25*0.9+0.2*0.8+0.25*0.7+0.15*0.6+0.15*0.9)) then raise exception 'FAIL: total %', t; end if;
  raise notice 'PASS server computes total (%)', t;
end $$;
do $$ begin
  perform submit_round('en','fluent','philosophical','double',30, 30, 900, 1,1,1,1,1, false);
  raise exception 'FAIL: 1800 wpm accepted';
exception when raise_exception then if sqlerrm <> 'invalid_round' then raise; end if; raise notice 'PASS impossible pace rejected'; end $$;
do $$ begin
  perform submit_round('en','learner','easy','straight',60, 600, 100, 0.5,0.5,0.5,0.5,0.5, false);
  raise exception 'FAIL: spoke longer than allotted';
exception when raise_exception then if sqlerrm <> 'invalid_round' then raise; end if; raise notice 'PASS overlong time rejected'; end $$;
do $$ begin
  perform submit_round('en','learner','easy','straight',60, 60, 100, 1.5,0.5,0.5,0.5,0.5, false);
  raise exception 'FAIL: component > 1';
exception when raise_exception then if sqlerrm <> 'invalid_round' then raise; end if; raise notice 'PASS out-of-range component rejected'; end $$;
do $$ begin
  insert into rounds (user_id, lang, level, difficulty, twist, speak_time, spoken, words, f,l,c,v,p, base, total)
  values (auth.uid(),'en','fluent','philosophical','double',30,30,50,1,1,1,1,1,100,99999);
  raise exception 'FAIL: direct round insert';
exception when insufficient_privilege then raise notice 'PASS no direct round inserts'; end $$;

-- Daily Table: same spin for everyone, once per day, must match
do $$ declare d daily_spins; e daily_spins; begin
  d := get_daily_spin();
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
  e := get_daily_spin();
  if d is distinct from e then raise exception 'FAIL: daily differs'; end if;
  perform submit_round('en','learner', d.difficulty, d.twist, d.speak_time, d.speak_time, 50, 0.5,0.5,0.5,0.5,0.5, true);
  begin
    perform submit_round('en','learner', d.difficulty, d.twist, d.speak_time, d.speak_time, 50, 0.9,0.9,0.9,0.9,0.9, true);
    raise exception 'FAIL: played daily twice';
  exception when raise_exception then if sqlerrm <> 'already_played_today' then raise; end if; end;
  raise notice 'PASS daily table is shared and single-play';
end $$;

-- leaderboards only show you and friends
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
do $$ begin
  if exists (select 1 from leaderboard('en') where username <> 'bob') then raise exception 'FAIL: stranger on leaderboard'; end if;
  raise notice 'PASS leaderboard limited to friends';
end $$;

-- anon can do nothing
reset role; set role anon;
do $$ begin
  perform search_users('ali');
  raise exception 'FAIL: anon can search';
exception when insufficient_privilege then raise notice 'PASS anon blocked'; end $$;
reset role;
-- rate limit
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
do $$ declare i int; begin
  for i in 1..30 loop perform search_users('car'); end loop;
  begin perform search_users('car'); raise exception 'FAIL: no rate limit';
  exception when sqlstate 'P0429' then raise notice 'PASS search rate-limited'; end;
end $$;
