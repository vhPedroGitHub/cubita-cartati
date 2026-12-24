-- Uses the same server-only passphrase as the existing room_sync RPC.
create schema if not exists dice_private;
revoke all on schema dice_private from public,anon,authenticated;
create table dice_private.players (
 id uuid primary key default gen_random_uuid(), name text not null,
 login text unique not null, password_hash text not null,
 wins bigint not null default 0, team_wins bigint not null default 0,
 points bigint not null default 0, games bigint not null default 0
);
create table dice_private.sessions (
 digest text primary key, account uuid not null references dice_private.players on delete cascade,
 expires timestamptz not null default now()+interval '30 days'
);
create index on dice_private.sessions(expires);
create index on dice_private.sessions(account);
create table dice_private.requests (
 bucket text primary key, hits int not null, expires timestamptz not null
);
alter table dice_private.players enable row level security;
alter table dice_private.sessions enable row level security;
alter table dice_private.requests enable row level security;
revoke all on all tables in schema dice_private from public,anon,authenticated;
create function public.dice_api(pass text, op text, arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a dice_private.players%rowtype;
 res jsonb;
 n int;
 rec jsonb;
begin
 -- A read on an unused key verifies the server secret without exposing it.
 perform public.room_sync(pass,'',0,null);
 if op='limit' then
   delete from dice_private.requests where expires<=now();
   insert into dice_private.requests as r values(arg->>'bucket',1,now()+interval '10 minutes')
   on conflict(bucket) do update set hits=r.hits+1 returning hits into n;
   return to_jsonb(n);
 elsif op='password' then
   select * into a from dice_private.players where login=arg->>'login';
   if not found then return null; end if;
   return jsonb_build_object('id',a.id,'hash',a.password_hash);
 elsif op='register' or op='login' then
   if op='register' then
     insert into dice_private.players(name,login,password_hash) values(arg->>'name',arg->>'login',arg->>'hash')
     on conflict(login) do nothing returning * into a;
   else
     select * into a from dice_private.players where id=(arg->>'id')::uuid;
   end if;
   if a.id is null then return null; end if;
   delete from dice_private.sessions where expires<=now() or digest=arg->>'old';
   insert into dice_private.sessions(digest,account) values(arg->>'digest',a.id);
   return to_jsonb(a.name);
 elsif op='logout' then
   delete from dice_private.sessions where digest=arg->>'digest';
   return null;
 elsif op='read' then
   select p.* into a from dice_private.players p join dice_private.sessions s on p.id=s.account
   where s.digest=arg->>'digest' and s.expires>now();
   if arg->>'code' is not null then
     res:=public.room_sync(pass,'D-'||(arg->>'code'),0,null);
   end if;
   return jsonb_build_object('user',case when a.id is null then null else jsonb_build_object('id',a.id,'name',a.name) end,'row',res);
 elsif op='write' then
   res:=public.room_sync(pass,'D-'||(arg->>'code'),(arg->>'version')::integer,arg->'room');
   -- The room version and all players' totals commit or roll back together.
   if res is not null then
     for rec in select value from jsonb_array_elements(arg->'results') loop
       update dice_private.players set games=games+1, points=points+(rec->>'points')::bigint,
        wins=wins+(rec->>'won')::int,team_wins=team_wins+(rec->>'teamWon')::int
        where id=(rec->>'id')::uuid;
     end loop;
   end if;
   return res;
 elsif op='ranking' then
   select coalesce(jsonb_agg(x),'[]'::jsonb) into res from (
    select name,wins,team_wins,points,games from dice_private.players where games>0
     order by case arg->>'sort' when 'wins' then wins when 'points' then points else team_wins end desc, name limit 100
   ) x;
   return res;
 end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function public.dice_api(text,text,jsonb) from public,authenticated;
grant execute on function public.dice_api(text,text,jsonb) to anon;
