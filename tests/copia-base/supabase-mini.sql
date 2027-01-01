-- Un Supabase en pequeño para tests/copia-base.mjs --con-postgres: los usuarios, los esquemas `auth` y `storage` con la forma de los
-- de verdad (solo lo que usan servidor/esquema.sql y servidor/mesa.sql) y lo que un proyecto nuevo trae puesto en `public`. Se aplica
-- igual a los dos Postgres de la prueba: el de origen, que luego recibe los esquemas de este repo, y el vacío.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role supabase_auth_admin nologin; create role supabase_storage_admin nologin;
create schema auth authorization supabase_auth_admin; create schema storage authorization supabase_storage_admin;
create schema vault; create schema extensions; create extension pgcrypto with schema extensions;
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;

create table auth.users (id uuid primary key, email varchar(255), encrypted_password varchar(255), role varchar(255), aud varchar(255), raw_app_meta_data jsonb, raw_user_meta_data jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz, confirmed_at timestamptz generated always as (email_confirmed_at) stored, banned_until timestamptz, is_anonymous boolean default false);
create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, provider text, identity_data jsonb, email text generated always as (lower(identity_data ->> 'email')) stored);
create table auth.sessions (id uuid primary key, user_id uuid not null references auth.users on delete cascade, created_at timestamptz, updated_at timestamptz, factor_id uuid, aal text, not_after timestamptz, refreshed_at timestamp, user_agent text, ip inet);
create table auth.one_time_tokens (id uuid primary key, user_id uuid not null references auth.users on delete cascade, token_type text, token_hash text, relates_to text, created_at timestamp default now(), updated_at timestamp default now());
create table auth.mfa_factors (id uuid primary key, user_id uuid not null references auth.users on delete cascade, factor_type text, status text, secret text, created_at timestamptz default now(), updated_at timestamptz default now());
create table auth.audit_log_entries (id uuid primary key, payload json, created_at timestamptz, ip_address varchar(64) default '');
create table auth.schema_migrations (version varchar(255) primary key); insert into auth.schema_migrations values ('20270101000000');
create table auth.refresh_tokens (id bigserial primary key, token varchar(255), session_id uuid references auth.sessions on delete cascade);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;

create table storage.buckets (id text primary key, name text not null unique, owner uuid, created_at timestamptz default now(), updated_at timestamptz default now(), public boolean default false, avif_autodetection boolean default false, file_size_limit bigint, allowed_mime_types text[], owner_id text);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner uuid, created_at timestamptz default now(), updated_at timestamptz default now(), last_accessed_at timestamptz default now(), metadata jsonb,
  path_tokens text[] generated always as (string_to_array(name, '/')) stored, version text, owner_id text, user_metadata jsonb);
alter table storage.objects enable row level security; alter table storage.buckets enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create function storage.protege() returns trigger language plpgsql as $$ begin raise exception 'no se toca a mano'; end $$;
create trigger protege_almacenes before insert on storage.buckets for each row when (current_setting('prueba.sembrar', true) is null) execute function storage.protege();
grant all on all tables in schema storage to anon, authenticated, service_role;

create table vault.secrets (id uuid primary key default gen_random_uuid(), name text, secret text);
create view vault.decrypted_secrets as select *, secret as decrypted_secret from vault.secrets;

-- Lo que un proyecto nuevo ya trae en `public`: permisos por omisión y la función que enciende los permisos por fila
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
create function public.rls_auto_enable() returns event_trigger language plpgsql security definer set search_path = 'pg_catalog' as $$ begin perform 1; end $$;
