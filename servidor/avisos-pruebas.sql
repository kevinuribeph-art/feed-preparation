-- Los avisos del iPhone (lote 5 de «Mesa 6.0») · SOLO para el proyecto de PRUEBAS. Nunca va en mesa.sql ni al real: lo aplica
-- `node tools/web.mjs avisos pruebas` (que después pone en `mesa.avisos_pruebas` la dirección del servicio simulado de ese
-- proyecto), y `node tools/web.mjs avisos real` no sigue si el real tiene `mesa.avisos_pruebas`.
--   mesa.avisos_pruebas         una fila: el prefijo `https://<proyecto>.supabase.co/functions/v1/push-falso/`; con ella,
--                               `mesa.avisos_endpoint_ok` acepta también esos endpoints (y `mesa_avisos_tic` deja fijar la hora)
--   mesa.avisos_falso           lo que recibe el servicio push simulado (push-falso.ts): cabeceras y cuerpo cifrado, para que la
--                               prueba lo descifre (las 2000 últimas filas)
--   mesa.zernio_falso_webhooks  los avisos automáticos dados de alta en el Zernio simulado (zernio-falso.ts), con su secreto (de
--                               pruebas), para que la prueba compruebe lo que puso `avisos-zernio`
-- Las dos funciones son solo para `service_role` (las llaman las funciones simuladas con la clave secreta del proyecto); la
-- prueba lee las tablas con la API de gestión. Se puede aplicar varias veces.

do $$
begin
  if to_regclass('mesa.avisos_config') is null then
    raise exception 'falta servidor/mesa.sql con el esquema 7 (los avisos): node tools/web.mjs mesa pruebas';
  end if;
end $$;

create table if not exists mesa.avisos_pruebas (
  id      boolean primary key default true check (id),
  prefijo text not null check (prefijo ~ '^https://[a-z0-9]{10,40}\.supabase\.co/functions/v1/push-falso/$')
);
create table if not exists mesa.avisos_falso (
  n         bigint generated always as identity primary key,
  que       text not null check (que ~ '^[a-z_]{1,20}$'),
  ruta      text check (ruta is null or char_length(ruta) <= 200),
  cabeceras jsonb,
  cuerpo    text check (cuerpo is null or char_length(cuerpo) <= 12000),
  hora      timestamptz not null default now()
);
create table if not exists mesa.zernio_falso_webhooks (
  id      text primary key,
  nombre  text,
  url     text,
  eventos jsonb,
  secreto text,
  creado  timestamptz not null default now()
);
revoke all on mesa.avisos_pruebas, mesa.avisos_falso, mesa.zernio_falso_webhooks from public, anon, authenticated, service_role;
revoke all on sequence mesa.avisos_falso_n_seq from public, anon, authenticated, service_role;
alter table mesa.avisos_pruebas        enable row level security;
alter table mesa.avisos_falso          enable row level security;
alter table mesa.zernio_falso_webhooks enable row level security;

create or replace function public.avisos_falso_guardar(que text, ruta text, cabeceras jsonb, cuerpo text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_n bigint;
begin
  insert into mesa.avisos_falso (que, ruta, cabeceras, cuerpo)
  values (avisos_falso_guardar.que, left(avisos_falso_guardar.ruta, 200),
          case when jsonb_typeof(avisos_falso_guardar.cabeceras) = 'object' and octet_length(avisos_falso_guardar.cabeceras::text) <= 4096
               then avisos_falso_guardar.cabeceras end,
          left(avisos_falso_guardar.cuerpo, 12000))
  returning n into v_n;
  delete from mesa.avisos_falso x where x.n <= v_n - 2000;
  return jsonb_build_object('ok', true, 'n', v_n);
end $$;

-- El Zernio simulado: `listar` (sin el secreto, como Zernio), `alta` ({name, url, events, secret}) y `baja` ({id}).
create or replace function public.zernio_falso_webhooks(op text, dato jsonb default '{}') returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_id text;
begin
  if op = 'listar' then
    return coalesce((select jsonb_agg(jsonb_build_object('_id', w.id, 'name', w.nombre, 'url', w.url, 'events', w.eventos) order by w.creado)
                       from mesa.zernio_falso_webhooks w), '[]'::jsonb);
  elsif op = 'alta' then
    v_id := left(md5(random()::text || clock_timestamp()::text), 24);   -- un id como los de Zernio (24 hex); sin pgcrypto
    insert into mesa.zernio_falso_webhooks (id, nombre, url, eventos, secreto)
    values (v_id, left(dato ->> 'name', 100), left(dato ->> 'url', 500), case when jsonb_typeof(dato -> 'events') = 'array' then dato -> 'events' end,
            left(dato ->> 'secret', 200));
    return jsonb_build_object('_id', v_id, 'name', dato ->> 'name', 'url', dato ->> 'url', 'events', dato -> 'events');
  elsif op = 'baja' then
    delete from mesa.zernio_falso_webhooks w where w.id = dato ->> 'id';
    return jsonb_build_object('borrado', found);
  end if;
  return jsonb_build_object('error', 'op: listar, alta o baja');
end $$;

revoke all on function public.avisos_falso_guardar(text, text, jsonb, text), public.zernio_falso_webhooks(text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.avisos_falso_guardar(text, text, jsonb, text), public.zernio_falso_webhooks(text, jsonb) to service_role;
