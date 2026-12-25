-- Test de sécurité de 01_base.sql sur un Postgres vide (avec une imitation de Supabase).
\set ON_ERROR_STOP 1
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','a@x','{"prenom":"Anne"}'),('00000000-0000-0000-0000-00000000000b','b@x','{"prenom":"Bruno"}'),
 ('00000000-0000-0000-0000-00000000000c','c@x','{"prenom":"www.pub.com"}'),('00000000-0000-0000-0000-00000000000d','d@x','{}'),('00000000-0000-0000-0000-00000000000e','e@x','{"prenom":"Modo"}');
update public.profils set role='moderateur' where nom='Modo';
create or replace function pg_temp.moi(x text) returns void language sql as $$ select set_config('request.jwt.claim.sub', case when x='' then '' else '00000000-0000-0000-0000-00000000000'||x end, false)::void $$;
create or replace function pg_temp.refuse(q text, quoi text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok refusé : % (%)', quoi, sqlerrm; return; end; raise exception 'PAS REFUSÉ : %', quoi; end $$;
create or replace function pg_temp.egal(a bigint, b bigint, quoi text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception 'FAUX % : % au lieu de %', quoi, a, b; end if; raise notice 'ok %', quoi; end $$;
select pg_temp.egal((select count(*) from public.profils where nom='Membre'),2,'prénom interdit ou vide remplacé');
set role authenticated;
select pg_temp.moi('a');
insert into public.publications(texte) values ('Priez pour ma famille');
insert into storage.objects(bucket_id,name) values('photos','00000000-0000-0000-0000-00000000000a/1.webp');
insert into public.publications(texte,photo) values ('Mon église','00000000-0000-0000-0000-00000000000a/1.webp');
select pg_temp.refuse($$insert into storage.objects(bucket_id,name) values('photos','00000000-0000-0000-0000-00000000000a/1.webp')$$,'échanger une photo déjà publiée');
select pg_temp.refuse($$insert into storage.objects(bucket_id,name) values('photos','00000000-0000-0000-0000-00000000000b/1.webp')$$,'photo dans le dossier d''un autre');
select pg_temp.refuse($$insert into public.publications(texte) values('écris-moi au 06 12 34 56 78')$$,'numéro');
select pg_temp.refuse($$insert into public.publications(texte) values('a.b@gmail.com')$$,'email');
select pg_temp.refuse($$insert into public.publications(texte) values('viens sur exemple.com')$$,'lien');
insert into public.publications(texte) values ('Jean 3:16, Psaume 119:105 et 1 Corinthiens 13:4-7, en 2026');
select pg_temp.refuse($$insert into public.publications(texte,statut) values('x y','ok')$$,'choisir son statut');
select pg_temp.refuse($$insert into public.publications(texte,photo) values('x y','00000000-0000-0000-0000-00000000000b/1.webp')$$,'photo d''un autre');
select pg_temp.refuse($$update public.profils set role='admin' where id=auth.uid()$$,'devenir admin');
select pg_temp.refuse($$update public.profils set banni=false$$,'toucher à banni');
select pg_temp.refuse($$update public.publications set nb_amen=999$$,'tricher sur les amens');
select pg_temp.refuse($$select public.moderer('publication',gen_random_uuid(),true)$$,'modérer sans droit');
select public.creer_groupe('Groupe secret','','eglise',true) as g \gset
insert into public.publications(texte,groupe) values('entre nous',:'g');
select code from public.groupe_codes where groupe=:'g' \gset
select pg_temp.moi('b');
select pg_temp.egal((select count(*) from public.fil()),2,'B voit 2 textes, ni la photo en attente ni le groupe privé');
select pg_temp.egal((select count(*) from public.publications where groupe is not null),0,'groupe privé fermé');
select pg_temp.egal((select count(*) from public.groupe_codes),0,'code caché');
select pg_temp.egal((select count(*) from storage.objects),0,'photo en attente invisible');
select pg_temp.refuse(format($$select public.rejoindre_groupe(%L)$$,:'g'),'entrer sans code');
select pg_temp.refuse(format($$insert into public.membres(groupe,qui) values(%L,auth.uid())$$,:'g'),'entrer de force');
select public.rejoindre_groupe(p_code=>lower(:'code'));
select pg_temp.egal((select count(*) from public.fil(p_groupe=>:'g')),1,'membre : voit le groupe');
select id as p from public.publications where texte like 'Priez%' \gset
insert into public.amens(publication) values(:'p'); insert into public.commentaires(publication,texte) values(:'p','Je prie');
select pg_temp.egal((select nb_amen+nb_com from public.publications where id=:'p'),2,'compteurs');
select pg_temp.refuse(format($$insert into public.commentaires(publication,texte) values(%L,'appelle 0612345678')$$,:'p'),'numéro en commentaire');
with x as (delete from public.publications returning 1) select pg_temp.egal((select count(*) from x),0,'effacer chez un autre');
insert into storage.objects(bucket_id,name) values('photos','00000000-0000-0000-0000-00000000000b/p.webp');
update public.profils set photo='00000000-0000-0000-0000-00000000000b/p.webp' where id=auth.uid();
select pg_temp.moi('e');
select pg_temp.egal((select count(*) from public.publications where statut='attente'),1,'modérateur voit l''attente');
select public.moderer('publication',(select id from public.publications where statut='attente'),true);
select pg_temp.moi('c');
select pg_temp.egal((select count(*) from storage.objects),1,'photo acceptée visible, photo de profil en attente non');
select pg_temp.egal((select count(auteur_photo) from public.fil()),0,'photo de profil cachée');
insert into public.signalements(genre,cible) values('publication',:'p');
select pg_temp.refuse(format($$insert into public.signalements(genre,cible) values('publication',%L)$$,:'p'),'signaler deux fois');
select pg_temp.moi('b'); insert into public.signalements(genre,cible) values('publication',:'p');
select pg_temp.moi('d'); insert into public.signalements(genre,cible) values('publication',:'p');
select pg_temp.egal((select count(*) from public.publications where id=:'p'),0,'caché après 3 signalements');
insert into public.blocages(bloque) values('00000000-0000-0000-0000-00000000000a');
select pg_temp.egal((select count(*) from public.fil()),0,'bloqué : plus rien de A');
select pg_temp.moi('a'); select pg_temp.egal((select count(*) from public.profils where id='00000000-0000-0000-0000-00000000000d'),0,'et A ne voit plus D');
select pg_temp.moi('e'); select public.moderer('profil','00000000-0000-0000-0000-00000000000b',false);
select pg_temp.moi('b'); select pg_temp.refuse($$insert into public.publications(texte) values('encore moi')$$,'compte banni');
select pg_temp.moi('c');
do $$ begin for i in 1..15 loop insert into public.publications(texte) values('message '||i); end loop; end $$;
select pg_temp.refuse($$insert into public.publications(texte) values('un de trop')$$,'16e message du jour');
select public.supprimer_mon_compte();
reset role;
select pg_temp.egal((select count(*) from public.publications where texte like 'message%'),0,'compte supprimé, messages aussi');
set role anon;
select pg_temp.refuse('select * from public.profils','anonyme : profils');
select pg_temp.refuse('select * from public.fil()','anonyme : fil');
