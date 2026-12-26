-- Parolia : églises ajoutées par les gens, prière ensemble, invitations.
-- À coller dans Supabase › SQL Editor › Run, après 01_base.sql. Peut être relancé sans danger.
-- Les tables sont fermées : l'application passe seulement par les fonctions ci-dessous.
-- Pour accepter une église : Table Editor › eglises › colonne statut : « attente » devient « ok » (ou « refuse »).

create table if not exists public.eglises (
  id uuid primary key default gen_random_uuid(),
  statut text not null default 'attente' check (statut in ('attente','ok','refuse')),
  nom text not null check (char_length(nom) between 3 and 80),
  confession text not null default '' check (char_length(confession) <= 40),
  adresse text not null default '' check (char_length(adresse) <= 160),
  horaires text not null default '' check (char_length(horaires) <= 200),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  cree timestamptz not null default now()
);
create index if not exists eglises_lieu on public.eglises (lat, lon) where statut = 'ok';
create table if not exists public.prieurs (
  id uuid primary key,
  vu timestamptz not null default now()
);
create index if not exists prieurs_vu on public.prieurs (vu);
create table if not exists public.invitations (
  ami uuid primary key,
  par uuid not null,
  cree timestamptz not null default now(),
  check (ami <> par)
);
create index if not exists invitations_par on public.invitations (par);
alter table public.eglises enable row level security;
alter table public.prieurs enable row level security;
alter table public.invitations enable row level security;
revoke all on public.eglises, public.prieurs, public.invitations from anon, authenticated;

create or replace function public.eglise_proposer(p_nom text, p_confession text, p_adresse text, p_horaires text, p_lat float8, p_lon float8)
returns text language plpgsql security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g'));
begin
  if char_length(n) not between 3 and 80 or p_lat is null or p_lon is null
    or p_lat not between -90 and 90 or p_lon not between -180 and 180 then return 'incomplet'; end if;
  if concat_ws(' ', n, p_adresse, p_horaires) ~* '(https?:|www\.|<)' then return 'lien'; end if;
  perform pg_advisory_xact_lock(7301);
  if exists (select 1 from public.eglises e where e.statut <> 'refuse' and lower(e.nom) = lower(n)
    and abs(e.lat - p_lat) < 0.005 and abs(e.lon - p_lon) < 0.005) then return 'deja'; end if;
  -- au-delà, on attend que les premières soient relues
  if (select count(*) from public.eglises where statut = 'attente') >= 500 then return 'plein'; end if;
  insert into public.eglises (nom, confession, adresse, horaires, lat, lon) values (n,
    left(btrim(coalesce(p_confession, '')), 40), left(btrim(coalesce(p_adresse, '')), 160),
    left(btrim(coalesce(p_horaires, '')), 200), round(p_lat::numeric, 5), round(p_lon::numeric, 5));
  return 'ok';
end $$;

create or replace function public.eglises_proches(p_lat float8, p_lon float8, p_km float8)
returns table (nom text, confession text, adresse text, horaires text, lat float8, lon float8)
language sql stable security definer set search_path = '' as $$
  select e.nom, e.confession, e.adresse, e.horaires, e.lat, e.lon from public.eglises e
  where e.statut = 'ok'
    and e.lat between p_lat - least(p_km, 50) / 111 and p_lat + least(p_km, 50) / 111
    and abs(e.lon - p_lon) <= least(p_km, 50) / (111 * greatest(cos(radians(p_lat)), 0.05))
  order by (e.lat - p_lat) ^ 2 + ((e.lon - p_lon) * cos(radians(p_lat))) ^ 2 limit 100 $$;

-- Le téléphone appelle cette fonction toutes les 30 secondes pendant la prière.
create or replace function public.prier_ensemble(p_moi uuid) returns int
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_moi is not null then
    delete from public.prieurs where vu < now() - interval '10 minutes';
    if (select count(*) from public.prieurs) < 20000 then
      insert into public.prieurs (id) values (p_moi) on conflict (id) do update set vu = now();
    end if;
  end if;
  return (select count(*) from public.prieurs where vu > now() - interval '75 seconds');
end $$;

create or replace function public.prier_fin(p_moi uuid) returns void
language sql volatile security definer set search_path = '' as $$ delete from public.prieurs where id = p_moi $$;

create or replace function public.invitation_arrivee(p_ami uuid, p_par uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_ami is null or p_par is null or p_ami = p_par then return; end if;
  if (select count(*) from public.invitations where par = p_par) >= 1000 then return; end if;
  insert into public.invitations (ami, par) values (p_ami, p_par) on conflict do nothing;
end $$;

create or replace function public.invitations_compte(p_moi uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.invitations where par = p_moi $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('eglise_proposer','eglises_proches','prier_ensemble','prier_fin','invitation_arrivee','invitations_compte')
  loop
    execute format('revoke all on function %s from public', f.s);
    execute format('grant execute on function %s to anon, authenticated', f.s);
  end loop;
end $$;
select 'Bloc 3 installé' as resultat;
