-- Parolia — réseau chrétien, étape 1 : profils, publications, groupes, modération.
-- À coller en une fois dans Supabase › SQL Editor › Run. Peut être relancé sans danger.

-- ============ Tables ============
create table if not exists public.profils (
  id uuid primary key references auth.users(id) on delete cascade,
  nom text not null default 'Membre' check (char_length(nom) between 2 and 40),
  bio text not null default '' check (char_length(bio) <= 200),
  eglise text not null default '' check (char_length(eglise) <= 60),
  photo text,
  photo_statut text not null default 'aucune' check (photo_statut in ('aucune','attente','ok','refuse')),
  role text not null default 'membre' check (role in ('membre','moderateur','admin')),
  banni boolean not null default false,
  cree timestamptz not null default now()
);
create table if not exists public.suivis (
  qui uuid not null references public.profils(id) on delete cascade,
  suivi uuid not null references public.profils(id) on delete cascade,
  cree timestamptz not null default now(),
  primary key (qui, suivi), check (qui <> suivi)
);
create table if not exists public.groupes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 3 and 50),
  description text not null default '' check (char_length(description) <= 300),
  genre text not null default 'priere' check (genre in ('priere','eglise','chorale','lecture','jeunes','autre')),
  prive boolean not null default false,
  createur uuid references public.profils(id) on delete set null,
  statut text not null default 'ok' check (statut in ('ok','cache')),
  nb_membres int not null default 0,
  cree timestamptz not null default now()
);
-- Le code d'un groupe privé est rangé à part : seuls ses membres peuvent le lire.
create table if not exists public.groupe_codes (
  groupe uuid primary key references public.groupes(id) on delete cascade,
  code text not null unique
);
create table if not exists public.membres (
  groupe uuid not null references public.groupes(id) on delete cascade,
  qui uuid not null references public.profils(id) on delete cascade,
  role text not null default 'membre' check (role in ('membre','responsable')),
  cree timestamptz not null default now(),
  primary key (groupe, qui)
);
create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null default auth.uid() references public.profils(id) on delete cascade,
  groupe uuid references public.groupes(id) on delete cascade,
  type text not null default 'priere' check (type in ('priere','temoignage','question','encouragement','verset')),
  texte text not null default '' check (char_length(texte) <= 1500),
  photo text,
  statut text not null default 'ok' check (statut in ('ok','attente','cache','refuse')),
  nb_amen int not null default 0,
  nb_com int not null default 0,
  cree timestamptz not null default now(),
  check (char_length(btrim(texte)) >= 2 or photo is not null)
);
create table if not exists public.amens (
  publication uuid not null references public.publications(id) on delete cascade,
  qui uuid not null default auth.uid() references public.profils(id) on delete cascade,
  cree timestamptz not null default now(),
  primary key (publication, qui)
);
create table if not exists public.commentaires (
  id uuid primary key default gen_random_uuid(),
  publication uuid not null references public.publications(id) on delete cascade,
  auteur uuid not null default auth.uid() references public.profils(id) on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 600),
  statut text not null default 'ok' check (statut in ('ok','cache','refuse')),
  cree timestamptz not null default now()
);
create table if not exists public.signalements (
  id uuid primary key default gen_random_uuid(),
  qui uuid not null default auth.uid() references public.profils(id) on delete cascade,
  genre text not null check (genre in ('publication','commentaire','profil','groupe')),
  cible uuid not null,
  motif text not null default '' check (char_length(motif) <= 300),
  traite boolean not null default false,
  cree timestamptz not null default now(),
  unique (qui, genre, cible)
);
create table if not exists public.blocages (
  qui uuid not null default auth.uid() references public.profils(id) on delete cascade,
  bloque uuid not null references public.profils(id) on delete cascade,
  cree timestamptz not null default now(),
  primary key (qui, bloque), check (qui <> bloque)
);
create index if not exists pub_date on public.publications (cree desc);
create index if not exists pub_auteur on public.publications (auteur, cree desc);
create index if not exists pub_groupe on public.publications (groupe, cree desc);
create index if not exists pub_photo on public.publications (photo) where photo is not null;
create index if not exists profil_photo on public.profils (photo) where photo is not null;
create index if not exists com_pub on public.commentaires (publication, cree);
create index if not exists com_auteur on public.commentaires (auteur, cree desc);
create index if not exists suivi_idx on public.suivis (suivi);
create index if not exists membres_qui on public.membres (qui);
create index if not exists blocages_bloque on public.blocages (bloque);

-- ============ Petites fonctions de contrôle ============
create or replace function public.est_moderateur() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profils where id = auth.uid() and role in ('moderateur','admin') and not banni) $$;
create or replace function public.est_actif() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profils where id = auth.uid() and not banni) $$;
create or replace function public.est_membre(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membres where groupe = g and qui = auth.uid()) $$;
create or replace function public.groupe_visible(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select g is null or exists (select 1 from public.groupes x where x.id = g and x.statut = 'ok'
    and (not x.prive or exists (select 1 from public.membres m where m.groupe = g and m.qui = auth.uid()))) $$;
create or replace function public.blocage_entre(a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocages where (qui = auth.uid() and bloque = a) or (qui = a and bloque = auth.uid())) $$;
-- Pas de lien, d'adresse e-mail ni de numéro de téléphone (protection des plus jeunes).
create or replace function public.texte_interdit(t text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(t, '') ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|fr|me|io|gg|ly|app|info|biz|ru|xyz|link|site|online)\M)'
      or coalesce(t, '') ~* '[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+'
      or coalesce(t, '') ~ '(\+?[0-9][ .\-]?){8,}' $$;

-- ============ Règles automatiques ============
create or replace function public.nouveau_membre() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n text := btrim(coalesce(new.raw_user_meta_data->>'prenom', ''));
begin
  if char_length(n) < 2 or public.texte_interdit(n) then n := 'Membre'; end if;
  insert into public.profils (id, nom) values (new.id, left(n, 40)) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists parolia_nouveau_membre on auth.users;
create trigger parolia_nouveau_membre after insert on auth.users for each row execute function public.nouveau_membre();

create or replace function public.avant_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.texte_interdit(new.nom) or public.texte_interdit(new.bio) or public.texte_interdit(new.eglise) then
    raise exception 'infos_interdites'; end if;
  if new.photo is distinct from old.photo then
    if new.photo is not null and split_part(new.photo, '/', 1) <> new.id::text then raise exception 'photo_invalide'; end if;
    new.photo_statut := case when new.photo is null then 'aucune' else 'attente' end;
  end if;
  return new;
end $$;
drop trigger if exists avant_profil on public.profils;
create trigger avant_profil before update of nom, bio, eglise, photo on public.profils for each row execute function public.avant_profil();

create or replace function public.avant_publication() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  new.auteur := auth.uid(); new.nb_amen := 0; new.nb_com := 0; new.cree := now();
  if public.texte_interdit(new.texte) then raise exception 'infos_interdites'; end if;
  if new.photo is not null and split_part(new.photo, '/', 1) <> auth.uid()::text then raise exception 'photo_invalide'; end if;
  if new.groupe is not null and not public.est_membre(new.groupe) then raise exception 'pas_membre'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.publications where auteur = auth.uid() and cree > now() - interval '1 day') >= 15 then
    raise exception 'limite_jour'; end if;
  -- Une photo attend toujours l'accord d'un modérateur.
  new.statut := case when new.photo is not null then 'attente' else 'ok' end;
  return new;
end $$;
drop trigger if exists avant_publication on public.publications;
create trigger avant_publication before insert on public.publications for each row execute function public.avant_publication();

create or replace function public.avant_commentaire() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  new.auteur := auth.uid(); new.statut := 'ok'; new.cree := now();
  if public.texte_interdit(new.texte) then raise exception 'infos_interdites'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.commentaires where auteur = auth.uid() and cree > now() - interval '1 day') >= 80 then
    raise exception 'limite_jour'; end if;
  return new;
end $$;
drop trigger if exists avant_commentaire on public.commentaires;
create trigger avant_commentaire before insert on public.commentaires for each row execute function public.avant_commentaire();

create or replace function public.compter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p uuid; g uuid;
begin
  if tg_table_name = 'membres' then
    g := coalesce(new.groupe, old.groupe);
    update public.groupes set nb_membres = (select count(*) from public.membres where groupe = g) where id = g;
    return null;
  end if;
  p := coalesce(new.publication, old.publication);
  if tg_table_name = 'amens' then
    update public.publications set nb_amen = (select count(*) from public.amens where publication = p) where id = p;
  else
    update public.publications set nb_com = (select count(*) from public.commentaires where publication = p and statut = 'ok') where id = p;
  end if;
  return null;
end $$;
drop trigger if exists compter on public.amens;
create trigger compter after insert or delete on public.amens for each row execute function public.compter();
drop trigger if exists compter on public.commentaires;
create trigger compter after insert or delete or update of statut on public.commentaires for each row execute function public.compter();
drop trigger if exists compter on public.membres;
create trigger compter after insert or delete on public.membres for each row execute function public.compter();

-- 3 personnes différentes signalent : caché en attendant un modérateur.
create or replace function public.apres_signalement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.signalements where genre = new.genre and cible = new.cible and not traite) >= 3 then
    if new.genre = 'publication' then update public.publications set statut = 'cache' where id = new.cible and statut = 'ok';
    elsif new.genre = 'commentaire' then update public.commentaires set statut = 'cache' where id = new.cible and statut = 'ok';
    elsif new.genre = 'groupe' then update public.groupes set statut = 'cache' where id = new.cible;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists apres_signalement on public.signalements;
create trigger apres_signalement after insert on public.signalements for each row execute function public.apres_signalement();

-- ============ Qui voit quoi, qui fait quoi ============
alter table public.profils enable row level security;
alter table public.suivis enable row level security;
alter table public.groupes enable row level security;
alter table public.groupe_codes enable row level security;
alter table public.membres enable row level security;
alter table public.publications enable row level security;
alter table public.amens enable row level security;
alter table public.commentaires enable row level security;
alter table public.signalements enable row level security;
alter table public.blocages enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('profils','suivis','groupes','groupe_codes','membres','publications','amens','commentaires','signalements','blocages')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

create policy lire on public.profils for select to authenticated
  using (id = auth.uid() or public.est_moderateur() or (not banni and not public.blocage_entre(id)));
create policy modifier on public.profils for update to authenticated using (id = auth.uid() and not banni) with check (id = auth.uid());

create policy lire on public.suivis for select to authenticated using (true);
create policy ajouter on public.suivis for insert to authenticated
  with check (qui = auth.uid() and public.est_actif() and not public.blocage_entre(suivi));
create policy retirer on public.suivis for delete to authenticated using (qui = auth.uid());

create policy lire on public.groupes for select to authenticated using (statut = 'ok' or public.est_moderateur());
create policy lire on public.groupe_codes for select to authenticated using (public.est_membre(groupe));
create policy lire on public.membres for select to authenticated using (qui = auth.uid() or public.groupe_visible(groupe));
create policy quitter on public.membres for delete to authenticated using (qui = auth.uid());

create policy lire on public.publications for select to authenticated using (
  auteur = auth.uid() or public.est_moderateur()
  or (statut = 'ok' and public.groupe_visible(groupe) and not public.blocage_entre(auteur)));
create policy ajouter on public.publications for insert to authenticated with check (auteur = auth.uid());
create policy effacer on public.publications for delete to authenticated using (auteur = auth.uid());

create policy lire on public.amens for select to authenticated using (qui = auth.uid());
create policy ajouter on public.amens for insert to authenticated
  with check (qui = auth.uid() and public.est_actif() and exists (select 1 from public.publications p where p.id = publication and p.statut = 'ok'));
create policy retirer on public.amens for delete to authenticated using (qui = auth.uid());

create policy lire on public.commentaires for select to authenticated using (
  public.est_moderateur() or ((statut = 'ok' or auteur = auth.uid()) and not public.blocage_entre(auteur)
  and exists (select 1 from public.publications p where p.id = publication)));
create policy ajouter on public.commentaires for insert to authenticated
  with check (auteur = auth.uid() and exists (select 1 from public.publications p where p.id = publication and p.statut = 'ok'));
create policy effacer on public.commentaires for delete to authenticated using (auteur = auth.uid());

create policy lire on public.signalements for select to authenticated using (qui = auth.uid() or public.est_moderateur());
create policy ajouter on public.signalements for insert to authenticated with check (qui = auth.uid() and public.est_actif());
create policy tout on public.blocages for all to authenticated using (qui = auth.uid()) with check (qui = auth.uid());

-- Droits exacts : tout ce qui n'est pas écrit ici est refusé.
revoke all on public.profils, public.suivis, public.groupes, public.groupe_codes, public.membres, public.publications,
  public.amens, public.commentaires, public.signalements, public.blocages from anon, authenticated;
grant select on public.profils, public.suivis, public.groupes, public.groupe_codes, public.membres, public.publications,
  public.amens, public.commentaires, public.signalements, public.blocages to authenticated;
grant update (nom, bio, eglise, photo) on public.profils to authenticated;
grant insert (qui, suivi), delete on public.suivis to authenticated;
grant delete on public.membres to authenticated;
grant insert (auteur, groupe, type, texte, photo), delete on public.publications to authenticated;
grant insert (publication, qui), delete on public.amens to authenticated;
grant insert (publication, auteur, texte), delete on public.commentaires to authenticated;
grant insert (qui, genre, cible, motif) on public.signalements to authenticated;
grant insert (qui, bloque), delete on public.blocages to authenticated;

-- ============ Actions appelées par l'application ============
create or replace function public.creer_groupe(p_nom text, p_description text, p_genre text, p_prive boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  if public.texte_interdit(p_nom) or public.texte_interdit(p_description) then raise exception 'infos_interdites'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.groupes where createur = auth.uid()) >= 5 then raise exception 'limite_groupes'; end if;
  insert into public.groupes (nom, description, genre, prive, createur)
    values (btrim(p_nom), btrim(coalesce(p_description, '')), p_genre, coalesce(p_prive, false), auth.uid()) returning id into g;
  insert into public.groupe_codes values (g, upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)));
  insert into public.membres (groupe, qui, role) values (g, auth.uid(), 'responsable');
  return g;
end $$;
create or replace function public.rejoindre_groupe(p_groupe uuid default null, p_code text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if not public.est_actif() then raise exception 'compte_bloque'; end if;
  if p_code is not null then
    select c.groupe into g from public.groupe_codes c join public.groupes x on x.id = c.groupe
      where c.code = upper(btrim(p_code)) and x.statut = 'ok';
  else
    select id into g from public.groupes where id = p_groupe and not prive and statut = 'ok';
  end if;
  if g is null then raise exception 'groupe_introuvable'; end if;
  insert into public.membres (groupe, qui) values (g, auth.uid()) on conflict do nothing;
  return g;
end $$;
-- Le fil, déjà prêt à afficher. Les règles ci-dessus s'appliquent (security invoker).
drop function if exists public.fil(timestamptz, uuid, uuid, text, boolean);
create function public.fil(p_avant timestamptz default null, p_groupe uuid default null, p_auteur uuid default null,
  p_type text default null, p_suivis boolean default false)
returns table (id uuid, auteur uuid, nom text, auteur_photo text, groupe uuid, groupe_nom text, type text, texte text,
  photo text, statut text, nb_amen int, nb_com int, cree timestamptz, mon_amen boolean)
language sql stable security invoker set search_path = '' as $$
  select p.id, p.auteur, a.nom, case when a.photo_statut = 'ok' or a.id = auth.uid() then a.photo end, p.groupe, g.nom, p.type, p.texte,
    p.photo, p.statut, p.nb_amen, p.nb_com, p.cree, exists (select 1 from public.amens m where m.publication = p.id and m.qui = auth.uid())
  from public.publications p join public.profils a on a.id = p.auteur left join public.groupes g on g.id = p.groupe
  where (p.statut = 'ok' or (p.auteur = auth.uid() and p.statut = 'attente'))
    and (p_avant is null or p.cree < p_avant)
    and (p_groupe is null or p.groupe = p_groupe)
    and (p_auteur is null or p.auteur = p_auteur)
    and (p_type is null or p.type = p_type)
    and (not coalesce(p_suivis, false) or p.auteur = auth.uid()
      or exists (select 1 from public.suivis s where s.qui = auth.uid() and s.suivi = p.auteur))
    and (p.groupe is null or p_groupe is not null or public.est_membre(p.groupe))
  order by p.cree desc limit 20 $$;
-- Un modérateur accepte ou refuse une publication, un commentaire, une photo de profil, un groupe, ou bannit un compte.
create or replace function public.moderer(p_genre text, p_cible uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_moderateur() then raise exception 'reserve_moderateurs'; end if;
  if p_genre = 'publication' then update public.publications set statut = case when p_ok then 'ok' else 'refuse' end where id = p_cible;
  elsif p_genre = 'commentaire' then update public.commentaires set statut = case when p_ok then 'ok' else 'refuse' end where id = p_cible;
  elsif p_genre = 'groupe' then update public.groupes set statut = case when p_ok then 'ok' else 'cache' end where id = p_cible;
  elsif p_genre = 'photo' then update public.profils set photo_statut = case when p_ok then 'ok' else 'refuse' end where id = p_cible and photo is not null;
  elsif p_genre = 'profil' then update public.profils set banni = not p_ok where id = p_cible and role = 'membre';
  else raise exception 'genre_inconnu'; end if;
  update public.signalements set traite = true where genre = p_genre and cible = p_cible;
end $$;
create or replace function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  delete from auth.users where id = auth.uid();
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('est_moderateur','est_actif','est_membre','groupe_visible','blocage_entre','texte_interdit',
      'nouveau_membre','avant_profil','avant_publication','avant_commentaire','compter','apres_signalement',
      'creer_groupe','rejoindre_groupe','fil','moderer','supprimer_mon_compte')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.proname not in ('nouveau_membre','avant_profil','avant_publication','avant_commentaire','compter','apres_signalement') then
      execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;

-- ============ Photos : dossier privé ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', false, 2097152, array['image/jpeg','image/webp'])
  on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/webp'];
drop policy if exists parolia_photos_lire on storage.objects;
create policy parolia_photos_lire on storage.objects for select to authenticated using (bucket_id = 'photos' and (
  (storage.foldername(name))[1] = auth.uid()::text or public.est_moderateur()
  or exists (select 1 from public.publications p where p.photo = name and p.statut = 'ok')
  or exists (select 1 from public.profils a where a.photo = name and a.photo_statut = 'ok')));
-- Une photo déjà publiée ou en attente ne peut pas être remplacée par une autre du même nom.
create or replace function public.photo_libre(n text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.publications where photo = n) and not exists (select 1 from public.profils where photo = n) $$;
revoke all on function public.photo_libre(text) from public, anon;
grant execute on function public.photo_libre(text) to authenticated;
drop policy if exists parolia_photos_ajouter on storage.objects;
create policy parolia_photos_ajouter on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.est_actif() and public.photo_libre(name));
drop policy if exists parolia_photos_effacer on storage.objects;
create policy parolia_photos_effacer on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
