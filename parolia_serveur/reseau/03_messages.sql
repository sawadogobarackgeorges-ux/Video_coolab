-- Parolia : messages privés entre deux personnes (texte, audio, photo, vidéo).
-- À coller dans Supabase › SQL Editor › Run, après 01_base.sql. Peut être relancé sans danger.
-- On ne peut écrire à quelqu'un qu'avec son code, et seulement après son accord.

create table if not exists public.codes_amis (
  qui uuid primary key references public.profils(id) on delete cascade,
  code text not null unique
);
create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profils(id) on delete cascade,
  b uuid not null references public.profils(id) on delete cascade,
  demandeur uuid not null,
  statut text not null default 'attente' check (statut in ('attente','ok')),
  vu_a timestamptz not null default now(),
  vu_b timestamptz not null default now(),
  cree timestamptz not null default now(),
  unique (a, b), check (a < b)
);
create index if not exists discussions_b on public.discussions (b);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  discussion uuid not null references public.discussions(id) on delete cascade,
  auteur uuid not null references public.profils(id) on delete cascade,
  genre text not null default 'texte' check (genre in ('texte','audio','photo','video')),
  texte text not null default '' check (char_length(texte) <= 2000),
  fichier text unique,
  duree int not null default 0 check (duree between 0 and 200),
  onde text not null default '' check (char_length(onde) <= 60),
  vignette text not null default '' check (char_length(vignette) <= 70000),
  cree timestamptz not null default now()
);
create index if not exists messages_fil on public.messages (discussion, cree desc);
create index if not exists messages_auteur on public.messages (auteur, cree desc);
-- Un message signalé est copié ici : l'équipe peut le lire même s'il est effacé ensuite.
create table if not exists public.messages_signales (
  id bigint generated always as identity primary key,
  qui uuid not null, auteur uuid not null, message uuid not null,
  genre text not null, texte text not null, fichier text, vignette text not null default '',
  motif text not null check (char_length(motif) <= 80),
  traite boolean not null default false,
  cree timestamptz not null default now(),
  unique (qui, message)
);

create or replace function public.dans_discussion(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.discussions where id = d and auth.uid() in (a, b)) $$;
create or replace function public.peut_ecrire(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.est_actif() and exists (select 1 from public.discussions x where x.id = d and x.statut = 'ok' and auth.uid() in (x.a, x.b)
    and not public.blocage_entre(case when x.a = auth.uid() then x.b else x.a end)) $$;

alter table public.codes_amis enable row level security;
alter table public.discussions enable row level security;
alter table public.messages enable row level security;
alter table public.messages_signales enable row level security;
revoke all on public.codes_amis, public.discussions, public.messages, public.messages_signales from anon, authenticated;
drop policy if exists lire on public.messages;
create policy lire on public.messages for select to authenticated using (public.dans_discussion(discussion));
grant select on public.messages to authenticated;

create or replace function public.mon_code(p_neuf boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  if p_neuf then delete from public.codes_amis where qui = auth.uid(); end if;
  select code into c from public.codes_amis where qui = auth.uid();
  if c is null then
    insert into public.codes_amis values (auth.uid(), upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
      on conflict (qui) do update set qui = excluded.qui returning code into c;
  end if;
  return c;
end $$;
create or replace function public.demander_discussion(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare lui uuid; d uuid; moi uuid := auth.uid();
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  perform pg_advisory_xact_lock(hashtext('discussion' || moi::text));
  select c.qui into lui from public.codes_amis c join public.profils p on p.id = c.qui
    where c.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and not p.banni;
  if lui is null or public.blocage_entre(lui) then raise exception 'code_inconnu'; end if;
  if lui = moi then raise exception 'ton_code'; end if;
  select id into d from public.discussions where a = least(moi, lui) and b = greatest(moi, lui);
  if d is not null then
    -- chacun a demandé l'autre : c'est un accord
    update public.discussions set statut = 'ok' where id = d and demandeur <> moi;
    return d;
  end if;
  if (select count(*) from public.discussions where demandeur = moi and cree > now() - interval '1 day') >= 20 then raise exception 'limite_jour'; end if;
  insert into public.discussions (a, b, demandeur) values (least(moi, lui), greatest(moi, lui), moi) returning id into d;
  return d;
end $$;
create or replace function public.repondre_discussion(p_id uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_ok then
    update public.discussions set statut = 'ok' where id = p_id and auth.uid() in (a, b) and demandeur <> auth.uid();
  else -- refuser, annuler sa demande, ou effacer toute la discussion
    delete from public.discussions where id = p_id and auth.uid() in (a, b);
  end if;
end $$;
create or replace function public.mes_discussions()
returns table (id uuid, autre uuid, nom text, photo text, statut text, a_moi boolean, genre text, texte text, cree timestamptz, dernier_de_moi boolean, non_lus int, vu_autre timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id, p.id, p.nom, case when p.photo_statut = 'ok' then p.photo end, d.statut, d.demandeur = auth.uid(),
    m.genre, left(m.texte, 120), coalesce(m.cree, d.cree), m.auteur = auth.uid(),
    (select count(*)::int from (select 1 from public.messages x where x.discussion = d.id and x.auteur <> auth.uid()
      and x.cree > case when d.a = auth.uid() then d.vu_a else d.vu_b end limit 100) n),
    case when d.a = auth.uid() then d.vu_b else d.vu_a end
  from public.discussions d
  join public.profils p on p.id = case when d.a = auth.uid() then d.b else d.a end
  left join lateral (select * from public.messages x where x.discussion = d.id order by x.cree desc limit 1) m on true
  where auth.uid() in (d.a, d.b) and not public.blocage_entre(p.id)
  order by 9 desc limit 200 $$;
create or replace function public.vu_discussion(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.discussions set vu_a = case when a = auth.uid() then now() else vu_a end, vu_b = case when b = auth.uid() then now() else vu_b end
  where id = p_id and auth.uid() in (a, b) $$;
create or replace function public.envoyer_message(p_discussion uuid, p_texte text default '', p_genre text default 'texte', p_fichier text default null,
  p_duree int default 0, p_onde text default '', p_vignette text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare i uuid; t text := btrim(coalesce(p_texte, '')); moi uuid := auth.uid();
begin
  if not public.peut_ecrire(p_discussion) then raise exception 'discussion_fermee'; end if;
  if p_genre = 'texte' then
    if t = '' or p_fichier is not null then raise exception 'vide'; end if;
  elsif p_fichier is null or p_fichier not like p_discussion::text || '/' || moi::text || '/%'
    or not exists (select 1 from storage.objects where bucket_id = 'messages' and name = p_fichier) then raise exception 'fichier_invalide';
  end if;
  perform pg_advisory_xact_lock(hashtext('message' || moi::text));
  if (select count(*) from public.messages where auteur = moi and cree > now() - interval '1 minute') >= 30
    or (select count(*) from public.messages where auteur = moi and cree > now() - interval '1 day') >= 1000
    or (p_genre <> 'texte' and (select count(*) from public.messages where auteur = moi and genre <> 'texte' and cree > now() - interval '1 day') >= 40)
    then raise exception 'limite_jour'; end if;
  insert into public.messages (discussion, auteur, genre, texte, fichier, duree, onde, vignette)
    values (p_discussion, moi, p_genre, t, p_fichier, least(greatest(coalesce(p_duree, 0), 0), 200), left(coalesce(p_onde, ''), 60), coalesce(p_vignette, '')) returning id into i;
  perform public.vu_discussion(p_discussion);
  return i;
end $$;
create or replace function public.effacer_message(p_id uuid) returns text
language sql security definer set search_path = '' as $$
  delete from public.messages where id = p_id and auteur = auth.uid() returning coalesce(fichier, '') $$;
create or replace function public.signaler_message(p_id uuid, p_motif text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.messages_signales (qui, auteur, message, genre, texte, fichier, vignette, motif)
    select auth.uid(), m.auteur, m.id, m.genre, m.texte, m.fichier, m.vignette, left(coalesce(p_motif, ''), 80) from public.messages m
    where m.id = p_id and m.auteur <> auth.uid() and public.dans_discussion(m.discussion) on conflict do nothing;
end $$;
-- Les fichiers que l'application doit effacer : les vieux, ou tous avant de supprimer un compte.
create or replace function public.mes_fichiers(p_jours int default 30) returns setof text
language sql stable security definer set search_path = '' as $$
  select name from storage.objects where bucket_id = 'messages' and (storage.foldername(name))[2] = auth.uid()::text
    and created_at < now() - make_interval(days => greatest(p_jours, 0)) limit 200 $$;
create or replace function public.place_fichier() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 150 from storage.objects where bucket_id = 'messages' and (storage.foldername(name))[2] = auth.uid()::text $$;
create or replace function public.en_uuid(t text) returns uuid
language plpgsql immutable set search_path = '' as $$ begin return t::uuid; exception when others then return null; end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('dans_discussion','peut_ecrire','mon_code','demander_discussion','repondre_discussion','mes_discussions',
      'vu_discussion','envoyer_message','effacer_message','signaler_message','mes_fichiers','place_fichier','en_uuid')
  loop execute format('revoke all on function %s from public, anon', f.s); execute format('grant execute on function %s to authenticated', f.s); end loop;
end $$;

-- Dossier privé : seuls les deux de la discussion peuvent ouvrir un fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('messages', 'messages', false, 12582912, array['image/jpeg','audio/mpeg','video/mp4','video/webm'])
  on conflict (id) do update set public = false, file_size_limit = 12582912, allowed_mime_types = array['image/jpeg','audio/mpeg','video/mp4','video/webm'];
drop policy if exists parolia_messages_lire on storage.objects;
create policy parolia_messages_lire on storage.objects for select to authenticated
  using (bucket_id = 'messages' and ((storage.foldername(name))[2] = auth.uid()::text or public.dans_discussion(public.en_uuid((storage.foldername(name))[1]))));
drop policy if exists parolia_messages_ajouter on storage.objects;
create policy parolia_messages_ajouter on storage.objects for insert to authenticated
  with check (bucket_id = 'messages' and (storage.foldername(name))[2] = auth.uid()::text
    and public.peut_ecrire(public.en_uuid((storage.foldername(name))[1])) and public.place_fichier());
drop policy if exists parolia_messages_effacer on storage.objects;
create policy parolia_messages_effacer on storage.objects for delete to authenticated
  using (bucket_id = 'messages' and (storage.foldername(name))[2] = auth.uid()::text);

-- Arrivée d'un message en direct
do $$ begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; when undefined_object then null; end $$;
select 'Messages privés installés' as resultat;
