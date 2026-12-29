\set ON_ERROR_STOP 1
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','a@x','{"prenom":"Anne"}'),('00000000-0000-0000-0000-00000000000b','b@x','{"prenom":"Bruno"}'),('00000000-0000-0000-0000-00000000000c','c@x','{"prenom":"Chris"}');
create or replace function pg_temp.moi(x text) returns void language sql as $$ select set_config('request.jwt.claim.sub', case when x='' then '' else '00000000-0000-0000-0000-00000000000'||x end, false)::void $$;
create or replace function pg_temp.refuse(q text, quoi text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok refusé : % (%)', quoi, sqlerrm; return; end; raise exception 'PAS REFUSÉ : %', quoi; end $$;
create or replace function pg_temp.egal(a bigint, b bigint, quoi text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception 'FAUX % : % au lieu de %', quoi, a, b; end if; raise notice 'ok %', quoi; end $$;
set role authenticated;
select pg_temp.moi('b'); select public.mon_code() as cb \gset
select pg_temp.egal((public.mon_code() = :'cb')::int,1,'code stable');
select pg_temp.moi('a');
select pg_temp.refuse($$select public.demander_discussion('ZZZZ')$$,'code inventé');
select pg_temp.refuse($$select * from public.codes_amis$$,'lire les codes');
select pg_temp.refuse($$select * from public.discussions$$,'lire les discussions des autres');
select public.demander_discussion(lower(:'cb')) as d \gset
select pg_temp.refuse(format($$select public.envoyer_message(%L,'coucou')$$,:'d'),'écrire avant son accord');
select public.repondre_discussion(:'d',true);
select pg_temp.refuse(format($$select public.envoyer_message(%L,'coucou')$$,:'d'),'accepter à la place de l''autre');
select pg_temp.moi('c');
select public.repondre_discussion(:'d',true); select public.repondre_discussion(:'d',false);
select pg_temp.moi('b');
select pg_temp.egal((select count(*) from public.mes_discussions() where statut='attente' and not a_moi and nom='Anne'),1,'B voit la demande, C n''a rien changé');
select public.repondre_discussion(:'d',true);
select public.envoyer_message(:'d','Bonjour Anne') as m \gset
select pg_temp.moi('a');
select pg_temp.egal((select non_lus from public.mes_discussions()),1,'1 non lu');
select pg_temp.egal((select count(*) from public.messages),1,'A lit le message');
select public.vu_discussion(:'d'); select pg_temp.egal((select non_lus from public.mes_discussions()),0,'vu');
select pg_temp.egal((public.effacer_message(:'m') is null)::int,1,'effacer le message d''un autre : rien');
select pg_temp.refuse($$insert into public.messages(discussion,auteur,texte) select id, '00000000-0000-0000-0000-00000000000b','faux' from (select gen_random_uuid() id) x$$,'écrire à la place d''un autre');
insert into storage.objects(bucket_id,name) values('messages',:'d'||'/00000000-0000-0000-0000-00000000000a/1.mp3');
select pg_temp.refuse(format($$insert into storage.objects(bucket_id,name) values('messages',%L)$$,:'d'||'/00000000-0000-0000-0000-00000000000b/1.mp3'),'fichier au nom d''un autre');
select pg_temp.refuse(format($$select public.envoyer_message(%L,'','audio',%L)$$,:'d',:'d'||'/00000000-0000-0000-0000-00000000000a/absent.mp3'),'fichier absent');
select public.envoyer_message(:'d','','audio',:'d'||'/00000000-0000-0000-0000-00000000000a/1.mp3',5,'123') as ma \gset
select pg_temp.moi('c');
select pg_temp.egal((select count(*) from public.messages),0,'C ne lit rien');
select pg_temp.egal((select count(*) from storage.objects where bucket_id='messages'),0,'C ne voit aucun fichier');
select pg_temp.egal((select count(*) from public.mes_discussions()),0,'C n''a aucune discussion');
select pg_temp.refuse(format($$select public.envoyer_message(%L,'intrus')$$,:'d'),'C ne peut pas écrire');
select pg_temp.refuse(format($$insert into storage.objects(bucket_id,name) values('messages',%L)$$,:'d'||'/00000000-0000-0000-0000-00000000000c/1.mp3'),'C ne dépose rien');
select public.signaler_message(:'ma','x');
select pg_temp.moi('b');
select pg_temp.egal((select count(*) from storage.objects where bucket_id='messages'),1,'B ouvre le fichier');
select public.signaler_message(:'ma','Méchant');
select pg_temp.refuse($$select * from public.messages_signales$$,'lire les signalements');
insert into public.blocages(qui,bloque) values(auth.uid(),'00000000-0000-0000-0000-00000000000a');
select pg_temp.moi('a');
select pg_temp.refuse(format($$select public.envoyer_message(%L,'encore moi')$$,:'d'),'écrire après un blocage');
select pg_temp.refuse(format($$select public.demander_discussion(%L)$$,:'cb'),'redemander après un blocage');
select pg_temp.egal((select count(*) from public.mes_fichiers(0)),1,'A retrouve ses fichiers à effacer');
select pg_temp.moi('');
select pg_temp.refuse($$select public.mon_code()$$,'sans compte');
reset role;
select pg_temp.egal((select count(*) from public.messages_signales),1,'un seul signalement, celui de B');
set role anon; select pg_temp.refuse($$select public.mes_discussions()$$,'visiteur'); select pg_temp.refuse($$select * from public.messages$$,'visiteur, messages'); reset role;
delete from auth.users where email='a@x';
select pg_temp.egal((select count(*) from public.messages),0,'compte supprimé : messages effacés');
