-- ============================================================================
-- Module « Renouvellement ASMAR 2027 » — schéma, sécurité (RLS) et stockage
-- À exécuter une fois dans Supabase : SQL Editor → New query → Run
-- ============================================================================

-- ---------- 1. Équipe ARECIE / Mu2S (comptes Supabase Auth) ----------
create table if not exists public.rnv_staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nom        text not null,
  role       text not null check (role in ('agent','gestionnaire','admin')),
  created_at timestamptz not null default now()
);

-- Rôle de l'utilisateur connecté (null pour un assuré non connecté)
create or replace function public.rnv_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.rnv_staff where user_id = auth.uid()
$$;

-- ---------- 2. Dossiers ----------
-- Le dossier complet est conservé en JSON (même structure que l'interface).
create table if not exists public.rnv_dossiers (
  id          text primary key,
  data        jsonb not null,
  statut      int  generated always as ((data->>'statut')::int) stored,
  wtw         text generated always as (upper(data->'adherent'->>'wtw')) stored,
  demo        boolean generated always as (coalesce((data->>'demo')::boolean,false)) stored,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists rnv_dossiers_statut_idx on public.rnv_dossiers(statut);
create index if not exists rnv_dossiers_wtw_idx on public.rnv_dossiers(wtw);

-- ---------- 3. Journal d'audit inviolable (ajout seul) ----------
create table if not exists public.rnv_audit (
  id          bigint generated always as identity primary key,
  dossier_id  text not null references public.rnv_dossiers(id) on delete cascade,
  at          timestamptz not null default now(),
  user_id     uuid,
  acteur      text not null,
  role        text,
  action      text not null,
  statut      int
);
create index if not exists rnv_audit_dossier_idx on public.rnv_audit(dossier_id, at);

-- Personne (pas même un administrateur) ne peut modifier ou effacer le journal
-- Seule exception : la suppression en cascade d'un dossier de démonstration.
create or replace function public.rnv_audit_immuable() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from public.rnv_dossiers where id = old.dossier_id) then
    return old;
  end if;
  raise exception 'Le journal d''audit est en ajout seul';
end $$;
drop trigger if exists rnv_audit_no_update on public.rnv_audit;
create trigger rnv_audit_no_update before update or delete on public.rnv_audit
  for each row execute function public.rnv_audit_immuable();

-- ---------- 4. Bordereaux d'envoi WTW ----------
create table if not exists public.rnv_bordereaux (
  id          text primary key,
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid(),
  dossiers    text[] not null
);

-- ---------- 5. Paramètres de campagne (une seule ligne) ----------
create table if not exists public.rnv_params (
  id    int primary key default 1 check (id = 1),
  data  jsonb not null
);
insert into public.rnv_params(id, data) values (1, jsonb_build_object(
  'dateLimite','2026-12-31T23:59',
  'attendus',2300,
  'wtwRegex','^[A-Za-z][0-9]{4}-?[0-9]{5}$',
  'wtwExemple','G1532-00XXX',
  'grille', jsonb_build_object(
    'cadre',    jsonb_build_array(198400,220800,232000),
    'maitrise', jsonb_build_array(132000,156600,168000),
    'employe',  jsonb_build_array(47600,53880,66400)),
  'seuilPriseEnCharge',3,
  'seuilComplement',10,
  'logos','{}'::jsonb
)) on conflict (id) do nothing;

-- ---------- 6. Fusion JSON récursive (objets fusionnés, tableaux remplacés) ----------
create or replace function public.rnv_merge(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select coalesce(a,'{}'::jsonb) || coalesce((
    select jsonb_object_agg(k,
      case when jsonb_typeof(a->k)='object' and jsonb_typeof(v)='object'
           then public.rnv_merge(a->k, v) else v end)
    from jsonb_each(b) as e(k, v)), '{}'::jsonb)
$$;

-- Appel par le serveur (clé secrète sb_secret_… ou ancienne clé service_role)
create or replace function public.rnv_is_service() returns boolean
language sql stable as $$
  select coalesce(auth.jwt()->>'role','') = 'service_role'
      or coalesce(current_setting('role', true),'') = 'service_role'
$$;

-- ---------- 7. Seule porte d'écriture sur un dossier existant ----------
-- Fusionne le changement, ajoute l'entrée d'historique et écrit le journal d'audit
-- dans la même transaction. Appelée par l'équipe (connectée) ou par le serveur
-- (clé service, pour les compléments des assurés).
create or replace function public.rnv_action(p_id text, p_patch jsonb, p_action text, p_acteur text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_role   text := public.rnv_role();
  v_srv    boolean := public.rnv_is_service();
  v_nom    text;
  v_statut int := nullif(p_patch->>'statut','')::int;
  v_now    timestamptz := now();
  v_entry  jsonb;
  v_data   jsonb;
begin
  if v_role is null and not v_srv then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  -- Étapes 5 à 7 (bordereau, carte, remise) réservées aux administrateurs
  if v_statut is not null and v_statut >= 5 and not v_srv and v_role <> 'admin' then
    raise exception 'Étape réservée aux administrateurs' using errcode = '42501';
  end if;
  select nom into v_nom from public.rnv_staff where user_id = auth.uid();
  v_nom := coalesce(v_nom, p_acteur, 'Assuré');
  p_patch := p_patch - 'historique' - 'updatedAt' - 'statutAt';
  v_entry := jsonb_strip_nulls(jsonb_build_object(
    'at', to_char(v_now at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'uid', auth.uid(), 'nom', v_nom,
    'role', case v_role when 'agent' then 'Agent de guichet' when 'gestionnaire' then 'Gestionnaire'
                        when 'admin' then 'Administrateur' else 'Assuré' end,
    'action', p_action, 'st', v_statut));
  update public.rnv_dossiers
     set data = public.rnv_merge(data, p_patch)
              || jsonb_build_object('historique', coalesce(data->'historique','[]'::jsonb) || jsonb_build_array(v_entry),
                                    'updatedAt', v_entry->'at')
              || case when v_statut is not null then jsonb_build_object('statutAt', v_entry->'at') else '{}'::jsonb end,
         updated_at = v_now
   where id = p_id
  returning data into v_data;
  if v_data is null then raise exception 'Dossier introuvable'; end if;
  insert into public.rnv_audit(dossier_id, at, user_id, acteur, role, action, statut)
  values (p_id, v_now, auth.uid(), v_nom, v_entry->>'role', p_action, v_statut);
  return v_data;
end $$;

-- Journalise la création d'un dossier (appelée par le serveur au dépôt)
create or replace function public.rnv_audit_creation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.rnv_audit(dossier_id, at, user_id, acteur, role, action, statut)
  values (new.id, now(), auth.uid(),
          coalesce(new.data->'historique'->0->>'nom','Assuré'),
          coalesce(new.data->'historique'->0->>'role','Assuré'),
          coalesce(new.data->'historique'->0->>'action','Dépôt enregistré'), 1);
  return new;
end $$;
drop trigger if exists rnv_dossiers_audit_insert on public.rnv_dossiers;
create trigger rnv_dossiers_audit_insert after insert on public.rnv_dossiers
  for each row execute function public.rnv_audit_creation();

-- ---------- 8. Règles d'accès (RLS) ----------
alter table public.rnv_staff      enable row level security;
alter table public.rnv_dossiers   enable row level security;
alter table public.rnv_audit      enable row level security;
alter table public.rnv_bordereaux enable row level security;
alter table public.rnv_params     enable row level security;

drop policy if exists staff_lit_equipe on public.rnv_staff;
create policy staff_lit_equipe on public.rnv_staff for select to authenticated
  using (public.rnv_role() is not null);

-- Dossiers : lecture par l'équipe ; création/suppression directes réservées aux
-- dossiers de démonstration (admin) ; les dépôts réels passent par le serveur.
drop policy if exists staff_lit_dossiers on public.rnv_dossiers;
create policy staff_lit_dossiers on public.rnv_dossiers for select to authenticated
  using (public.rnv_role() is not null);
drop policy if exists admin_cree_demo on public.rnv_dossiers;
create policy admin_cree_demo on public.rnv_dossiers for insert to authenticated
  with check (public.rnv_role() = 'admin' and coalesce((data->>'demo')::boolean,false));
drop policy if exists admin_supprime_demo on public.rnv_dossiers;
create policy admin_supprime_demo on public.rnv_dossiers for delete to authenticated
  using (public.rnv_role() = 'admin' and demo);

drop policy if exists staff_lit_audit on public.rnv_audit;
create policy staff_lit_audit on public.rnv_audit for select to authenticated
  using (public.rnv_role() is not null);

drop policy if exists staff_lit_bordereaux on public.rnv_bordereaux;
create policy staff_lit_bordereaux on public.rnv_bordereaux for select to authenticated
  using (public.rnv_role() is not null);
drop policy if exists admin_cree_bordereaux on public.rnv_bordereaux;
create policy admin_cree_bordereaux on public.rnv_bordereaux for insert to authenticated
  with check (public.rnv_role() = 'admin');

drop policy if exists tous_lisent_params on public.rnv_params;
create policy tous_lisent_params on public.rnv_params for select to anon, authenticated using (true);
drop policy if exists admin_modifie_params on public.rnv_params;
create policy admin_modifie_params on public.rnv_params for update to authenticated
  using (public.rnv_role() = 'admin') with check (public.rnv_role() = 'admin');

revoke all on function public.rnv_action(text,jsonb,text,text) from public, anon;
grant execute on function public.rnv_action(text,jsonb,text,text) to authenticated, service_role;

-- ---------- 9. Temps réel (mise à jour instantanée des écrans de l'équipe) ----------
do $$ begin
  alter publication supabase_realtime add table public.rnv_dossiers;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.rnv_bordereaux;
exception when duplicate_object then null; end $$;

-- ---------- 10. Stockage ----------
-- « rnv-pieces » : privé, chiffré au repos, consulté par URL signées temporaires.
-- Les assurés y déposent via des URL de dépôt signées émises par le serveur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rnv-pieces','rnv-pieces', false, 20971520,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;
-- « rnv-public » : logos de l'accusé de réception (lecture publique)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rnv-public','rnv-public', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists rnv_pieces_lecture_equipe on storage.objects;
create policy rnv_pieces_lecture_equipe on storage.objects for select to authenticated
  using (bucket_id = 'rnv-pieces' and public.rnv_role() is not null);
drop policy if exists rnv_pieces_depot_equipe on storage.objects;
create policy rnv_pieces_depot_equipe on storage.objects for insert to authenticated
  with check (bucket_id = 'rnv-pieces' and public.rnv_role() is not null);
drop policy if exists rnv_public_depot_admin on storage.objects;
create policy rnv_public_depot_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'rnv-public' and public.rnv_role() = 'admin');

-- ============================================================================
-- Ajouter un membre de l'équipe (après l'avoir invité dans Authentication → Users) :
--   insert into public.rnv_staff(user_id, nom, role)
--   select id, 'Roger FLAN', 'admin' from auth.users where email = 'votre@email';
-- Rôles : 'agent' (guichet) · 'gestionnaire' (contrôle) · 'admin' (tout)
-- ============================================================================
