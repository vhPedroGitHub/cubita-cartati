create table public.rooms (
 code text primary key, version integer not null default 1, data jsonb not null,
 updated_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
revoke all on public.rooms from public, anon, authenticated;
create function public.room_sync(pass text, room_id text, expected integer, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if encode(sha256(convert_to(pass,'UTF8')),'hex') is distinct from 'REEMPLAZAR_POR_SHA256_DE_ROOM_SECRET' then
   raise exception 'Forbidden';
 end if;
 if payload is null then
   select jsonb_build_object('version', version, 'data', data) into result
   from public.rooms where code=room_id and updated_at > now()-interval '7 days';
 elsif expected=0 then
   delete from public.rooms where updated_at <= now()-interval '7 days';
   insert into public.rooms(code,data) values(room_id,payload) on conflict do nothing returning to_jsonb(version) into result;
 else
   update public.rooms set version=version+1,data=payload,updated_at=now()
   where code=room_id and version=expected returning to_jsonb(version) into result;
 end if;
 return result;
end $$;
revoke all on function public.room_sync(text,text,integer,jsonb) from public,authenticated;
grant execute on function public.room_sync(text,text,integer,jsonb) to anon;
