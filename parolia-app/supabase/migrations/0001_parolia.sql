-- =====================================================================
-- Parolia : schéma Supabase (PostgreSQL) avec sécurité ligne par ligne (RLS)
-- À exécuter une fois dans Supabase > SQL Editor.
--
-- Principe : l'appli marche d'abord HORS LIGNE (Bible, notes, prières sur le
-- téléphone). Ces tables servent à synchroniser entre appareils et à la
-- communauté (groupes, mur de prière, églises).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Églises locales
-- ---------------------------------------------------------------------
create table public.churches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  city text,
  country text,
  announcements_json jsonb not null default '[]'::jsonb,
  schedule_json jsonb not null default '[]'::jsonb,      -- horaires des cultes
  podcast_url text,
  sermons_notes_template text,
  admin_ids uuid[] not null default '{}',                -- responsables pouvant modifier l'église
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Profils (un par compte)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique check (username is null or char_length(username) between 2 and 30),
  avatar_url text,
  preferred_translation text not null default 'LSG',
  streak_count int not null default 0 check (streak_count >= 0),
  grace_days int not null default 1 check (grace_days >= 0),
  church_id uuid references public.churches (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Crée le profil automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Texte biblique (traductions supplémentaires téléchargeables)
-- ---------------------------------------------------------------------
create table public.bible_verses (
  id bigint generated always as identity primary key,
  translation_code text not null,
  book_id smallint not null check (book_id between 1 and 66),
  chapter smallint not null check (chapter > 0),
  verse smallint not null check (verse > 0),
  text text not null,
  strong_numbers_json jsonb,
  unique (translation_code, book_id, chapter, verse)
);
create index bible_verses_chapter_idx on public.bible_verses (translation_code, book_id, chapter);

-- ---------------------------------------------------------------------
-- Surlignages, notes et signets
-- ---------------------------------------------------------------------
create table public.user_annotations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id smallint not null check (book_id between 1 and 66),
  chapter smallint not null check (chapter > 0),
  verse_start smallint not null check (verse_start > 0),
  verse_end smallint not null check (verse_end >= verse_start),
  highlight_color text check (highlight_color in ('jaune', 'vert', 'bleu', 'rose', 'violet')),
  note_text text,                                        -- chiffré côté téléphone quand le verrouillage est activé
  tags_array text[] not null default '{}',
  is_bookmark boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_annotations_user_idx on public.user_annotations (user_id, book_id, chapter);

-- ---------------------------------------------------------------------
-- Prières (carnet personnel + mur de prière quand is_public)
-- ---------------------------------------------------------------------
create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  details text check (details is null or char_length(details) <= 2000),
  category text not null default 'moi' check (category in ('moi', 'famille', 'eglise', 'monde')),
  is_answered boolean not null default false,
  answered_date timestamptz,
  testimony_text text,
  is_public boolean not null default false,
  is_anonymous boolean not null default false,
  prayer_count int not null default 0,
  is_hidden boolean not null default false,              -- masqué par la modération
  created_at timestamptz not null default now()
);
create index prayer_requests_wall_idx on public.prayer_requests (created_at desc) where is_public and not is_hidden;

-- « J'ai prié pour toi » : une fois par personne et par prière
create table public.prayer_support (
  prayer_id uuid not null references public.prayer_requests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (prayer_id, user_id)
);

create or replace function public.bump_prayer_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.prayer_requests set prayer_count = prayer_count + 1 where id = new.prayer_id;
  return new;
end $$;

create trigger on_prayer_support
  after insert on public.prayer_support
  for each row execute function public.bump_prayer_count();

-- ---------------------------------------------------------------------
-- Mémorisation (répétition espacée)
-- ---------------------------------------------------------------------
create table public.memorized_verses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  verse_ref text not null,
  mastery_level smallint not null default 0 check (mastery_level between 0 and 5),
  ease real not null default 2.5,
  interval_days int not null default 0,
  next_review_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, verse_ref)
);

-- ---------------------------------------------------------------------
-- Plans de lecture
-- ---------------------------------------------------------------------
create table public.reading_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text,
  duration_days int not null check (duration_days > 0),
  content_json jsonb not null,                           -- [{ "day": 1, "refs": ["Jean 1"] }, …]
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.plan_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.reading_plans (id) on delete cascade,
  started_at date not null default current_date,
  days_done int[] not null default '{}',
  primary key (user_id, plan_id)
);

-- ---------------------------------------------------------------------
-- Groupes de lecture et d'étude
-- (les membres sont dans une table à part : plus sûr qu'un tableau)
-- ---------------------------------------------------------------------
create table public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  plan_id uuid references public.reading_plans (id) on delete set null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.study_group_members (
  group_id uuid not null references public.study_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'membre' check (role in ('membre', 'animateur')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_day int,                                          -- discussion sous un jour du plan
  body text not null check (char_length(body) between 1 and 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index group_messages_group_idx on public.group_messages (group_id, created_at);

-- Rejoindre un groupe avec son code d'invitation
create or replace function public.join_group(code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  select id into gid from public.study_groups where invite_code = upper(code);
  if gid is null then raise exception 'Code invalide'; end if;
  insert into public.study_group_members (group_id, user_id) values (gid, auth.uid()) on conflict do nothing;
  return gid;
end $$;

-- Vrai si l'utilisateur connecté est membre du groupe
create or replace function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.study_group_members where group_id = gid and user_id = auth.uid());
$$;

-- Le créateur devient membre animateur
create or replace function public.add_group_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.study_group_members (group_id, user_id, role) values (new.id, new.owner_id, 'animateur');
  return new;
end $$;

create trigger on_study_group_created
  after insert on public.study_groups
  for each row execute function public.add_group_owner();

-- ---------------------------------------------------------------------
-- Modération : signaler et bloquer (exigé par Apple et Google)
-- ---------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('prayer', 'message', 'user')),
  target_id uuid not null,
  reason text,
  created_at timestamptz not null default now()
);

create table public.blocked_users (
  user_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id)
);

-- ---------------------------------------------------------------------
-- Cache des explications de l'IA (rempli seulement par les Edge Functions)
-- ---------------------------------------------------------------------
create table public.ai_cache (
  key text primary key,                                  -- ex. « contexte:43:3:16 »
  mode text not null,
  answer text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Suppression du compte en un clic (RGPD) : tout part en cascade
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users where id = auth.uid();
end $$;

-- =====================================================================
-- Sécurité ligne par ligne
-- =====================================================================
alter table public.churches enable row level security;
alter table public.profiles enable row level security;
alter table public.bible_verses enable row level security;
alter table public.user_annotations enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.prayer_support enable row level security;
alter table public.memorized_verses enable row level security;
alter table public.reading_plans enable row level security;
alter table public.plan_progress enable row level security;
alter table public.study_groups enable row level security;
alter table public.study_group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.reports enable row level security;
alter table public.blocked_users enable row level security;
alter table public.ai_cache enable row level security;    -- aucune règle : seul le serveur y accède

-- Contenus publics en lecture
create policy "Bible lisible par tous" on public.bible_verses for select using (true);
create policy "Plans lisibles par tous" on public.reading_plans for select using (is_published);
create policy "Églises lisibles par tous" on public.churches for select using (true);
create policy "Créer une église" on public.churches for insert to authenticated
  with check (auth.uid() = any (admin_ids));
create policy "Responsables modifient leur église" on public.churches for update to authenticated
  using (auth.uid() = any (admin_ids)) with check (auth.uid() = any (admin_ids));

-- Profils : chacun voit les profils (pseudo, avatar), ne modifie que le sien
create policy "Profils visibles des connectés" on public.profiles for select to authenticated using (true);
create policy "Modifier son profil" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Données strictement personnelles
create policy "Mes annotations" on public.user_annotations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Mes versets mémorisés" on public.memorized_verses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Ma progression" on public.plan_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Mes blocages" on public.blocked_users for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Signaler" on public.reports for insert to authenticated with check (reporter_id = auth.uid());

-- Prières : les miennes en entier ; celles du mur si publiques, non masquées et auteur non bloqué
create policy "Mes prières" on public.prayer_requests for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Mur de prière" on public.prayer_requests for select to authenticated
  using (
    is_public and not is_hidden
    and not exists (select 1 from public.blocked_users b where b.user_id = auth.uid() and b.blocked_id = prayer_requests.user_id)
  );
create policy "J'ai prié pour toi" on public.prayer_support for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.prayer_requests p where p.id = prayer_id and p.is_public and not p.is_hidden)
  );
create policy "Voir mes soutiens" on public.prayer_support for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.prayer_requests p where p.id = prayer_id and p.user_id = auth.uid()));

-- Groupes : visibles et modifiables par leurs membres
create policy "Groupes de mes groupes" on public.study_groups for select to authenticated using (public.is_group_member(id));
create policy "Créer un groupe" on public.study_groups for insert to authenticated with check (owner_id = auth.uid());
create policy "Le créateur modifie" on public.study_groups for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Le créateur supprime" on public.study_groups for delete to authenticated using (owner_id = auth.uid());
create policy "Membres de mes groupes" on public.study_group_members for select to authenticated using (public.is_group_member(group_id));
create policy "Quitter un groupe" on public.study_group_members for delete to authenticated using (user_id = auth.uid());
create policy "Lire les messages du groupe" on public.group_messages for select to authenticated
  using (
    public.is_group_member(group_id) and not is_hidden
    and not exists (select 1 from public.blocked_users b where b.user_id = auth.uid() and b.blocked_id = group_messages.user_id)
  );
create policy "Écrire dans mon groupe" on public.group_messages for insert to authenticated
  with check (user_id = auth.uid() and public.is_group_member(group_id));
create policy "Supprimer mon message" on public.group_messages for delete to authenticated using (user_id = auth.uid());

-- Droits d'accès explicites
grant usage on schema public to anon, authenticated;
grant select on public.bible_verses, public.reading_plans, public.churches to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on public.ai_cache from anon, authenticated;
grant execute on function public.join_group(text), public.delete_my_account(), public.is_group_member(uuid) to authenticated;

-- Temps réel : mur de prière et discussions de groupe
alter publication supabase_realtime add table public.prayer_requests, public.prayer_support, public.group_messages;
