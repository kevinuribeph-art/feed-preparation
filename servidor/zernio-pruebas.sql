-- Lo que recibe el Zernio simulado de la orden `subir` (lote 7 de «Mesa 6.0») · SOLO para el proyecto de PRUEBAS. Nunca va en
-- mesa.sql ni al real: lo aplica `node tools/web.mjs zernio pruebas` antes de desplegar el simulado (zernio-falso.ts), y la orden
-- con el real nunca lo lleva.
--   mesa.zernio_falso_subidas   lo que recibió el simulado: cada `presign` con su tamaño, cada subida a su almacén (los bytes, su
--                               SHA-256, el Content-Type y si traía Authorization), cada `DELETE /posts/<id>` (como `post/<id>`)
--                               y, en la v2, cada confirmación de una subida (como `completa/<nombre>`),
--                               para que tests/zernio-servidor.mjs compruebe lo que mandó la función (las 2000 últimas filas)
-- La función es solo para `service_role`: la llama el simulado con la clave secreta del proyecto, y la prueba también, con la de
-- pruebas. Ni public, ni anon, ni authenticated. Se puede aplicar varias veces.
--   zernio_falso_subidas('poner',  {que, nombre, n, sha256, tipo, auth})
--   zernio_falso_subidas('leer',   {nombre}  o  {partes: [texto, …]})   las filas con ese nombre, o cuyo nombre lleva alguna parte
--   zernio_falso_subidas('vaciar', {partes: [texto, …]}  o  {})         las que llevan alguna parte; sin partes, todas

do $$
begin
  if to_regnamespace('mesa') is null then
    raise exception 'falta el esquema mesa: node tools/web.mjs mesa pruebas';
  end if;
end $$;

create table if not exists mesa.zernio_falso_subidas (
  id     bigint generated always as identity primary key,
  que    text not null check (que in ('presign', 'subida', 'borrado', 'completa')),
  nombre text not null check (char_length(nombre) between 1 and 200),
  n      bigint check (n is null or n between 0 and 100000000),
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  tipo   text check (tipo is null or char_length(tipo) <= 100),
  auth   boolean,
  en     timestamptz not null default now()
);
create index if not exists zernio_falso_subidas_nombre on mesa.zernio_falso_subidas (nombre);
revoke all on mesa.zernio_falso_subidas from public, anon, authenticated, service_role;
revoke all on sequence mesa.zernio_falso_subidas_id_seq from public, anon, authenticated, service_role;
alter table mesa.zernio_falso_subidas enable row level security;
-- La v2 (lote 5 de «Mesa 10.0», D-717): también `completa`, la confirmación de una subida (`completa/<nombre>`); en una tabla de antes,
-- su regla se cambia aquí.
alter table mesa.zernio_falso_subidas drop constraint if exists zernio_falso_subidas_que_check;
alter table mesa.zernio_falso_subidas add constraint zernio_falso_subidas_que_check check (que in ('presign', 'subida', 'borrado', 'completa'));

create or replace function public.zernio_falso_subidas(op text, dato jsonb default '{}') returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_id bigint;
  v_n  bigint;
begin
  if op = 'poner' then
    insert into mesa.zernio_falso_subidas (que, nombre, n, sha256, tipo, auth)
    values (dato ->> 'que', left(dato ->> 'nombre', 200), (dato ->> 'n')::bigint, dato ->> 'sha256', left(dato ->> 'tipo', 100),
            (dato ->> 'auth')::boolean)
    returning id into v_id;
    delete from mesa.zernio_falso_subidas x where x.id <= v_id - 2000;
    return jsonb_build_object('ok', true, 'id', v_id);
  elsif op = 'leer' then
    -- Sin nombre ni partes, nada (nunca toda la tabla); una parte de menos de 6 letras no cuenta.
    return coalesce((select jsonb_agg(jsonb_build_object('que', s.que, 'nombre', s.nombre, 'n', s.n, 'sha256', s.sha256, 'tipo', s.tipo,
                                                          'auth', s.auth, 'en', s.en) order by s.id)
                       from mesa.zernio_falso_subidas s
                      where s.nombre = dato ->> 'nombre'
                         or (jsonb_typeof(dato -> 'partes') = 'array'
                             and exists (select 1 from jsonb_array_elements_text(dato -> 'partes') p(t)
                                          where char_length(p.t) >= 6 and strpos(s.nombre, p.t) > 0))), '[]'::jsonb);
  elsif op = 'vaciar' then
    if jsonb_typeof(dato -> 'partes') = 'array' then
      delete from mesa.zernio_falso_subidas s
       where exists (select 1 from jsonb_array_elements_text(dato -> 'partes') p(t) where char_length(p.t) >= 6 and strpos(s.nombre, p.t) > 0);
    else
      delete from mesa.zernio_falso_subidas s where true;
    end if;
    get diagnostics v_n = row_count;
    return jsonb_build_object('ok', true, 'borradas', v_n);
  end if;
  return jsonb_build_object('error', 'op: poner, leer o vaciar');
end $$;

revoke all on function public.zernio_falso_subidas(text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.zernio_falso_subidas(text, jsonb) to service_role;
