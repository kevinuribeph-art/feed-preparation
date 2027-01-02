-- Mesa de trabajo · copia en el servidor (Supabase, Postgres 15+). Lote 2 del traspaso C (.claude/rediseno/traspaso/plan.md).
-- Un registro por cada registro de IndexedDB de la Mesa, su historial, el turno (qué ordenador tiene la Mesa), la versión
-- mínima de la app, la época, el registro de actividad y las fotos en un almacenamiento privado. El contrato para los lotes
-- 3 a 6 está en .claude/rediseno/traspaso/contrato.md (fuera de git).
-- Lo aplica `node tools/web.mjs mesa <pruebas|real>` (en el real, con `--si`); la versión mínima, `mesa-version`; la época,
-- `mesa-epoca`; la actividad se mira con `actividad`.
-- Necesita `servidor/esquema.sql` (usa `public.es_dueno()`) y no cambia nada del portal: ni sus funciones, ni sus tablas, ni
-- sus políticas `archivos_*`.
--
-- Se puede aplicar varias veces sin perder datos: crea lo que falta (`if not exists`), rehace funciones (`create or replace`),
-- permisos, disparadores y sus propias políticas `mesa_*`; nunca `drop table` ni `truncate`. Una función que cambie de
-- parámetros necesita antes su `drop function if exists` con la firma vieja (si no, quedarían dos y PostgREST no sabría cuál
-- llamar). Lleva su versión (`v_archivo`, abajo): súbela en cada cambio; un archivo más viejo que el aplicado no se aplica.
--
-- Reglas (plan: «Lo que guarda el servidor», «Reglas para construirlo»; lecciones 88, 89, 94, 118, 120, 121, 136):
--   · Solo Kevin (`public.duenos`). Cada función `mesa_*` que se llama con una sesión entra por `mesa.puerta` (D-1042), lo primero
--     de todo: comprueba `dueno_cuenta()` (si no, «ajeno») y después `es_dueno()`, que con el interruptor encendido pide además el
--     código de su app (si no, el rechazo `verificacion`, D-262) y su sesión abierta en `auth.sessions` (si no, el rechazo `sesion`:
--     cerró todas, D-298). Ninguna decide por su cuenta (PU1, PU2). Las de las tareas no pasan por ella: no llevan sesión, las llama
--     una función del servidor con su llave. El esquema `mesa` no se expone en
--     la API (no está en los esquemas de PostgREST) y nadie más que su dueño lo usa; las funciones son la única puerta.
--   · La hora la pone el servidor (`now()`), nunca el aparato; las respuestas dan la hora del servidor y las edades en
--     segundos, para que el cliente no use su reloj.
--   · Una Mesa a la vez: el turno, con un número que crece cada vez que alguien la reclama. Una escritura con un turno que no
--     es el vigente se rechaza entera, y también la de una app más vieja que la mínima (D-060 entre ordenadores). Quitarle la
--     Mesa a otro ordenador lo decide Kevin (`forzar`) y queda apuntado.
--   · Cada registro lleva su versión (la sube el servidor). Un cambio sobre una versión que no es la última se rechaza solo
--     (los demás del lote entran) y dice cuál es la última y quién la escribió.
--   · Se baja por número de orden, nunca por hora, y por páginas. El número se da con la fila del turno bloqueada, de un
--     contador de esa fila (no de una secuencia, que no es transaccional): nunca se confirma un número menor después de uno
--     mayor, así que quien baja «desde N» no se salta nada. La época (un uuid) cambia si se restaura una copia: los cursores
--     y las versiones de otra época no valen.
--   · Nada se borra de verdad: un borrado deja el registro con `valor` nulo (lápida) y su último valor en el historial.
--   · Historial: la versión anterior de cada registro, 30 días. Siempre si la escribió otro ordenador u otro turno; entre
--     escrituras del mismo ordenador y turno, como mucho una cada 5 minutos. Lo poda la propia escritura, como mucho 50 filas
--     por llamada (sin pg_cron).
--   · Topes de un lote: 500 cambios, 2 MB por valor y 4 MB en total (los tableros reales pesan de 13 a 413 KB).
--   · Actividad (`mesa.actividad`): llamadas de quien no es Kevin, rechazos, choques, reclamos del turno y borrados masivos.
--     Solo se añaden filas (un disparador impide todo lo demás, salvo la poda de 90 días que hace la propia escritura).
--     Nunca valores de registros, tokens, claves ni IP.
--   · Un rechazo NO es un error HTTP: una fila escrita en la misma transacción que acaba en `raise` se desharía con ella. Las
--     funciones apuntan la fila y devuelven, con HTTP 200, `{ok: false, error: {codigo, http, mensaje, …}}`; lo que sale
--     bien lleva `ok: true`. Errores HTTP solo quedan para lo que no llega a la función (sin sesión: 401; nombre o
--     parámetros mal: 404; un texto que `jsonb` no admite: 400) o un fallo inesperado (5xx).

do $$
declare
  v_archivo constant integer := 17;   -- la versión de este archivo (súbela en cada cambio). 3: mesa_turno_ver (lote 3). 4: el código de la app y `total` (D-262). 5: el portal en «Avisos» (D-278). 6: «Es mío» / «No lo reconozco», la sesión cerrada y «Visto» en el servidor (D-298, D-299). 7: los avisos del iPhone (lote 5 de «Mesa 6.0»). 8: la guardia de LaLiga y las caducidades (lote 6 de «Mesa 6.0», D-481, D-482). 9: el latido dice si el editor tiene cambios sin aplicar y «Cancelar» retira la petición (varias ventanas, lote 5, D-566, D-567). 10: el borrado de los vídeos de los reels (lote 7 de «Mesa 7.0», D-597). 11: los avisos por lo que son: «publicado» de Zernio y lo que avisa cada casilla (lote 7b de «Mesa 8.0», D-648). 12: el buzón, lo que Finanzas y Personal pide a la Mesa («Sin frontera», lote 4, D-846). 13: la última copia buena de cada origen y el correo si una lleva días sin hacerse («varios aparatos», lote 3, D-1012). 14: el almacén `originales`, de quién es cada archivo y el espejo de la copia («varios aparatos», lote 5, D-1032). 15: quién hizo cada cambio y una sola puerta («varios aparatos», lote 6, D-1042, D-1043). 16: el timbre («varios aparatos», lote 7, D-1052). 17: lo que entra en la copia de los archivos («varios aparatos», lote 10, D-1084)
  v_aplicada integer := 0;
begin
  if to_regprocedure('public.es_dueno()') is null or to_regprocedure('public.dueno_cuenta()') is null
     or to_regprocedure('public.sesion_viva()') is null then
    raise exception 'falta servidor/esquema.sql (con dueno_cuenta, D-262, y sesion_viva, D-298): aplícalo antes (node tools/web.mjs esquema …)';
  end if;
  if to_regclass('mesa.ajustes') is not null then
    select coalesce((to_jsonb(a) ->> 'esquema')::integer, 0) into v_aplicada from mesa.ajustes a where a.id;
  end if;
  if coalesce(v_aplicada, 0) > v_archivo then
    raise exception 'este mesa.sql (esquema %) es más viejo que el aplicado (%): no se aplica', v_archivo, v_aplicada;
  end if;
  perform set_config('mesa.esquema_archivo', v_archivo::text, true);   -- lo apunta la última línea
end $$;

create schema if not exists mesa;

-- ───────────────────────── Tablas ─────────────────────────

-- Una sola fila: la versión mínima de la Mesa que puede escribir (la pone `tools/web.mjs mesa-version`; aplicar este archivo
-- otra vez no la cambia; «0.0»: sin mínima), la época (un uuid que solo cambia a mano, con `mesa-epoca`, tras restaurar una
-- copia de la base) y la versión de este archivo que está aplicada.
create table if not exists mesa.ajustes (
  id             boolean primary key default true check (id),
  version_minima text not null default '0.0' check (version_minima ~ '^[0-9]{1,4}\.[0-9]{1,4}$'),
  cambiada       timestamptz not null default now()
);
insert into mesa.ajustes (id) values (true) on conflict (id) do nothing;
alter table mesa.ajustes add column if not exists epoca uuid not null default gen_random_uuid();
alter table mesa.ajustes add column if not exists esquema integer not null default 0;

-- El turno (una sola fila): qué ordenador tiene la Mesa y el contador de los números de orden.
create table if not exists mesa.turno (
  id          boolean primary key default true check (id),
  numero      bigint not null default 0 check (numero >= 0),   -- crece cada vez que alguien la reclama
  dispositivo text check (dispositivo is null or dispositivo ~ '^[A-Za-z0-9_-]{8,64}$'),   -- quién la tiene (null: nadie)
  desde       timestamptz,                                      -- desde cuándo la tiene
  latido      timestamptz,                                      -- su último latido (o escritura)
  cola        integer check (cola is null or cola >= 0),        -- cambios en cola que dijo en ese latido
  cola_desde  timestamptz,                                      -- desde qué latido dice tener cola sin vaciar
  pide        text check (pide is null or pide ~ '^[A-Za-z0-9_-]{8,64}$'),   -- quién la pide (pedirla no la cambia)
  pide_desde  timestamptz,
  orden       bigint not null default 0 check (orden >= 0),     -- el último número de orden dado
  check ((dispositivo is null) = (desde is null)),
  check ((pide is null) = (pide_desde is null))
);
insert into mesa.turno (id) values (true) on conflict (id) do nothing;
-- La última vez que quien la pide volvió a pedirla: una petición que nadie renueva es de alguien que se fue.
alter table mesa.turno add column if not exists pide_ultima timestamptz;
-- Si quien tiene la Mesa tiene el editor abierto con cambios sin aplicar (esquema 9, varias ventanas lote 5, D-567): lo dice en su
-- latido y quien la pide lo pregunta antes de quitársela. null: no lo dijo (una Mesa anterior, el iPhone) o nadie la tiene.
alter table mesa.turno add column if not exists editor boolean;

-- Un registro por cada (almacén, clave) de IndexedDB. Las claves son texto: en la 4.29 todas lo son (ids y «cliente|AAAA-MM»).
create table if not exists mesa.registros (
  almacen     text not null check (almacen ~ '^[a-z][a-z0-9_]{0,39}$'),
  clave       text not null check (char_length(clave) between 1 and 512),
  valor       jsonb,                                            -- null: borrado (lápida)
  version     bigint not null check (version >= 1),             -- la sube el servidor en cada escritura
  orden       bigint not null check (orden >= 1),               -- número de orden de su última escritura
  app         text not null check (app ~ '^[0-9]{1,4}\.[0-9]{1,4}$'),   -- versión de la Mesa que la escribió
  dispositivo text not null check (dispositivo ~ '^[A-Za-z0-9_-]{8,64}$'),
  hora        timestamptz not null default now(),               -- hora del servidor de su última escritura
  borrado     timestamptz,                                      -- cuándo se borró (null: vivo)
  primary key (almacen, clave),
  check ((valor is null) = (borrado is not null))
);
create unique index if not exists registros_orden on mesa.registros (orden);
-- El turno con que se escribió (null en lo escrito antes de esta columna): con el dispositivo, dice si un choque es el propio
-- lote de quien lo manda, cuya respuesta se perdió.
alter table mesa.registros add column if not exists turno bigint;
-- Quién hizo el cambio (D-1043): la cuenta que lo mandó, sacada de su sesión y nunca de lo que diga el aparato. Null en lo escrito antes
-- de esta columna. Sin `references`: quitar una cuenta no puede tocar lo que escribió.
alter table mesa.registros add column if not exists usuario uuid;

-- Versiones anteriores, 30 días. Nunca una lápida (no hay nada que recuperar).
create table if not exists mesa.historial (
  id          bigint generated always as identity primary key,
  almacen     text not null,
  clave       text not null,
  valor       jsonb not null,
  version     bigint not null,
  orden       bigint not null,
  app         text not null,
  dispositivo text not null,
  hora        timestamptz not null,                             -- cuándo se escribió esa versión
  guardada    timestamptz not null default now()                -- cuándo pasó al historial
);
create index if not exists historial_clave on mesa.historial (almacen, clave, guardada desc);
create index if not exists historial_guardada on mesa.historial (guardada);
alter table mesa.historial add column if not exists turno bigint;
alter table mesa.historial add column if not exists usuario uuid;   -- quién escribió esa versión (D-1043)

-- Registro de actividad: solo se añaden filas. Nunca valores de registros, tokens, claves ni IP (una IP sería un dato personal
-- de los clientes). El detalle es corto (2 KB como mucho): almacén, clave (un id), cuántos, el código del rechazo, la app…
create table if not exists mesa.actividad (
  id          bigint generated always as identity primary key,   -- se confirman en orden (bloqueo propio en `mesa.apuntar`)
  hora        timestamptz not null default now(),
  tipo        text not null check (tipo ~ '^[a-z_]{1,40}$'),
  usuario     uuid,                                               -- auth.uid() de quien llamó
  dispositivo text check (dispositivo is null or dispositivo ~ '^[A-Za-z0-9_-]{8,64}$'),   -- el que envió la Mesa
  detalle     jsonb not null default '{}' check (jsonb_typeof(detalle) = 'object' and octet_length(detalle::text) <= 2048)
);
create index if not exists actividad_hora on mesa.actividad (hora);
create index if not exists actividad_usuario on mesa.actividad (usuario, hora);
-- La sesión de entrada (`session_id` del token): distingue dos aparatos con la misma cuenta.
alter table mesa.actividad add column if not exists sesion text check (sesion is null or char_length(sesion) <= 64);

-- Los ordenadores que han tenido la Mesa alguna vez: «nunca visto» no depende del historial ni de ninguna poda.
create table if not exists mesa.dispositivos (
  dispositivo text primary key check (dispositivo ~ '^[A-Za-z0-9_-]{8,64}$'),
  primera     timestamptz not null default now(),                 -- la primera vez que la reclamó
  usuario     uuid
);

-- Lo que Kevin dijo de cada aparato (esquema 6, D-298): «Es mío» (`reconocido`) o «No lo reconozco» (`rechazado`, que además
-- cerró todas sus sesiones). Lo último que dijo manda: una de las dos, o ninguna.
alter table mesa.dispositivos add column if not exists reconocido timestamptz;
alter table mesa.dispositivos add column if not exists rechazado timestamptz;

-- «Visto» de los avisos de «Nube», en el servidor (esquema 6, D-299): una fila por aviso visto en cualquier aparato, con un
-- número que crece (`n`) para que cada Mesa pida solo lo nuevo. `mesa.actividad` solo admite filas nuevas, por eso va aparte;
-- se va con su aviso (la poda de 90 días de la actividad).
create table if not exists mesa.vistos (
  aviso       bigint primary key references mesa.actividad (id) on delete cascade,
  n           bigint generated always as identity unique,
  hora        timestamptz not null default now(),
  dispositivo text check (dispositivo is null or dispositivo ~ '^[A-Za-z0-9_-]{8,64}$')   -- dónde se pulsó
);

-- Solo se añaden filas a `actividad`: cambiar, vaciar o borrar se rechaza, salvo la poda de 90 días de `mesa_escribir`
-- (que lo marca con `mesa.poda` solo dentro de su transacción).
create or replace function mesa.actividad_fija() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and current_setting('mesa.poda', true) = '1' then return old; end if;
  raise exception 'actividad: solo se añaden filas' using errcode = '42501';
end $$;
drop trigger if exists actividad_fija on mesa.actividad;
create trigger actividad_fija before update or delete on mesa.actividad for each row execute function mesa.actividad_fija();
drop trigger if exists actividad_fija_vaciar on mesa.actividad;
create trigger actividad_fija_vaciar before truncate on mesa.actividad for each statement execute function mesa.actividad_fija();

-- ───────────────────────── Permisos del esquema ─────────────────────────
-- Nadie más que su dueño: ni uso del esquema ni de sus tablas para anon, authenticated ni service_role. RLS activo y sin
-- políticas, por si algún día alguien concede algo: no se vería ninguna fila. Las funciones `mesa_*` (security definer)
-- entran como dueño.

revoke all on schema mesa from public, anon, authenticated, service_role;
revoke all on all tables in schema mesa from public, anon, authenticated, service_role;
revoke all on all sequences in schema mesa from public, anon, authenticated, service_role;
alter table mesa.ajustes      enable row level security;
alter table mesa.turno        enable row level security;
alter table mesa.registros    enable row level security;
alter table mesa.historial    enable row level security;
alter table mesa.actividad    enable row level security;
alter table mesa.dispositivos enable row level security;
alter table mesa.vistos       enable row level security;

-- ───────────────────────── Ayudantes (solo para las funciones `mesa_*`) ─────────────────────────

drop function if exists mesa.comprobar(text, text);

-- «4.10» → {4,10}: las versiones se comparan como números (4.9 < 4.10), nunca como texto.
create or replace function mesa.version_num(v text) returns integer[]
  language sql immutable strict set search_path = '' as $$
  select array[split_part(v, '.', 1)::integer, split_part(v, '.', 2)::integer];
$$;

-- Una versión de app solo si está bien escrita (en la actividad no entra texto libre).
create or replace function mesa.app_ok(a text) returns text
  language sql immutable set search_path = '' as $$
  select case when a ~ '^[0-9]{1,4}\.[0-9]{1,4}$' then a end;
$$;

create or replace function mesa.epoca() returns uuid
  language sql stable set search_path = '' as $$
  select x.epoca from mesa.ajustes x where x.id;
$$;

-- La forma única de un rechazo: `{ok: false, error: {codigo, http, mensaje, …}}` (HTTP 200: ver la cabecera).
create or replace function mesa.rechazo(codigo text, http integer, mensaje text, extra jsonb default '{}') returns jsonb
  language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false,
    'error', jsonb_build_object('codigo', codigo, 'http', http, 'mensaje', mensaje) || coalesce(extra, '{}'::jsonb));
$$;

-- Apuntar una fila de actividad. El bloqueo hace que dos llamadas a la vez confirmen sus filas en el orden de sus ids, así
-- que leer «desde el id N» no se salta ninguna. Un detalle de más de 2 KB pierde antes claves de su muestra (la mitad cada
-- vez) y, si aún no cabe, se queda en lo esencial (función, código, tope, cuántos, almacén y almacenes): la fila no se pierde.
create or replace function mesa.apuntar(p_tipo text, p_disp text, p_det jsonb) returns void
  language plpgsql volatile set search_path = '' as $$
declare
  v_det jsonb := coalesce(p_det, '{}'::jsonb);
  v_n integer;
begin
  if octet_length(v_det::text) > 2048 and jsonb_typeof(v_det -> 'claves') = 'array' then
    v_n := jsonb_array_length(v_det -> 'claves');
    while v_n > 0 and octet_length(v_det::text) > 2048 loop
      v_n := v_n / 2;
      v_det := jsonb_set(v_det, '{claves}', coalesce((select jsonb_agg(e.v order by e.i) from jsonb_array_elements(v_det -> 'claves')
                 with ordinality e(v, i) where e.i <= v_n), '[]'::jsonb)) || jsonb_build_object('recortado', true);
    end loop;
  end if;
  if octet_length(v_det::text) > 2048 then
    v_det := jsonb_strip_nulls(jsonb_build_object('recortado', true, 'funcion', v_det -> 'funcion', 'codigo', v_det -> 'codigo',
      'tope', v_det -> 'tope', 'cuantos', v_det -> 'cuantos', 'almacen', left(v_det ->> 'almacen', 40),
      'almacenes', case when octet_length((v_det -> 'almacenes')::text) <= 1024 then v_det -> 'almacenes' end));
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mesa.actividad', 0));
  insert into mesa.actividad (tipo, usuario, sesion, dispositivo, detalle)
  values (p_tipo, auth.uid(), left(auth.jwt() ->> 'session_id', 64),
          case when p_disp ~ '^[A-Za-z0-9_-]{8,64}$' then p_disp end, v_det);
end $$;

-- Un rechazo de Kevin: deja su fila (`tipo = 'rechazo'`, con la función y el código) salvo que el mismo rechazo (dispositivo,
-- función, código y tope) ya se apuntara hace menos de un minuto, y se devuelve con la época.
create or replace function mesa.rechazar(p_fn text, p_disp text, p_r jsonb, p_det jsonb default '{}') returns jsonb
  language plpgsql volatile set search_path = '' as $$
declare
  v_cod text := p_r #>> '{error,codigo}';
  v_tope text := coalesce(p_det ->> 'tope', p_r #>> '{error,tope}');
  v_disp text := case when p_disp ~ '^[A-Za-z0-9_-]{8,64}$' then p_disp end;
begin
  perform pg_advisory_xact_lock(hashtextextended('mesa.actividad', 0));
  if not exists (select 1 from mesa.actividad a
                  where a.tipo = 'rechazo' and a.hora > now() - interval '1 minute' and a.dispositivo is not distinct from v_disp
                    and a.detalle ->> 'funcion' = p_fn and a.detalle ->> 'codigo' = v_cod
                    and (a.detalle ->> 'tope') is not distinct from v_tope) then
    perform mesa.apuntar('rechazo', v_disp, jsonb_build_object('funcion', p_fn, 'codigo', v_cod, 'http', p_r #> '{error,http}')
                                            || coalesce(p_det, '{}'::jsonb));
  end if;
  return p_r || jsonb_build_object('epoca', mesa.epoca());
end $$;

-- Una llamada de una sesión que no es la de Kevin: se apunta y se rechaza sin decir nada del contenido. Como mucho 10 filas
-- por minuto y usuario, y 60 por minuto entre todos (al llegar, una fila `ajeno_tope` por minuto): nadie llena la tabla.
create or replace function mesa.ajeno(p_fn text, p_disp text) returns jsonb
  language plpgsql volatile set search_path = '' as $$
declare
  v_suyas integer;
  v_todas integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('mesa.actividad', 0));
  select count(*) filter (where a.usuario is not distinct from auth.uid()), count(*) into v_suyas, v_todas
    from mesa.actividad a where a.tipo = 'ajeno' and a.hora > now() - interval '1 minute';
  if v_todas >= 60 then
    if not exists (select 1 from mesa.actividad a where a.tipo = 'ajeno_tope' and a.hora > now() - interval '1 minute') then
      perform mesa.apuntar('ajeno_tope', p_disp, jsonb_build_object('funcion', p_fn, 'en_un_minuto', v_todas));
    end if;
  elsif v_suyas < 10 then
    perform mesa.apuntar('ajeno', p_disp, jsonb_build_object('funcion', p_fn));
  end if;
  return mesa.rechazo('permiso', 403, 'sin permiso');
end $$;

-- Kevin sin un código de su app de los últimos 30 días (D-262): su propio rechazo, `verificacion`, nunca «ajeno». Se apunta
-- como cualquier rechazo (uno por minuto, dispositivo y función): sin el código, alguien con su contraseña también llega aquí.
-- Antes, si su sesión ya no está abierta (cerró todas con «No lo reconozco», `rescate` o una contraseña nueva: D-298), el rechazo
-- `sesion`: la Mesa lleva a entrar otra vez, sin pedir el código ni apartar nada.
create or replace function mesa.sin_codigo(p_fn text, p_disp text) returns jsonb
  language plpgsql volatile set search_path = '' as $$
begin
  if not public.sesion_viva() then
    return mesa.rechazar(p_fn, p_disp, mesa.rechazo('sesion', 401, 'la sesión se cerró: entra otra vez'));
  end if;
  return mesa.rechazar(p_fn, p_disp, mesa.rechazo('verificacion', 401, 'falta el código de tu app: escríbelo para seguir'));
end $$;

-- La puerta (D-1042): la única entrada de las funciones que se llaman con una sesión. Null si pasa; si no, el rechazo, ya apuntado.
-- `p_disp`, el aparato que dice ser, o null si esa función no lo pide. Hoy pasa solo Kevin; quién más entre, y a qué, se decide aquí.
-- `is not true`: si una de las dos no supiera contestar, no se pasa.
create or replace function mesa.puerta(p_fn text, p_disp text) returns jsonb
  language plpgsql volatile set search_path = '' as $$
begin
  if public.dueno_cuenta() is not true then return mesa.ajeno(p_fn, p_disp); end if;
  if public.es_dueno() is not true then return mesa.sin_codigo(p_fn, p_disp); end if;
  return null;
end $$;

-- El dispositivo y la versión de la app: forma y mínima. Null si valen; si no, el rechazo (sin apuntar: lo hace quien llama).
create or replace function mesa.validar(d text, a text) returns jsonb
  language plpgsql stable set search_path = '' as $$
declare
  v_min text;
begin
  if d is null or d !~ '^[A-Za-z0-9_-]{8,64}$' then
    return mesa.rechazo('forma', 400, 'dispositivo no válido: de 8 a 64 letras, cifras, - o _');
  end if;
  if a is null or a !~ '^[0-9]{1,4}\.[0-9]{1,4}$' then return mesa.rechazo('forma', 400, 'app no válida: su versión como «4.31»'); end if;
  select x.version_minima into v_min from mesa.ajustes x where x.id;
  if mesa.version_num(a) < mesa.version_num(v_min) then
    return mesa.rechazo('app', 426, format('esta Mesa es más vieja que la mínima (%s): recárgala', v_min),
                        jsonb_build_object('version_minima', v_min));
  end if;
  return null;
end $$;

-- Segundos desde una hora, según el servidor; nunca negativos (`now()` es la hora en que empezó la transacción).
create or replace function mesa.hace(h timestamptz) returns bigint
  language sql stable set search_path = '' as $$
  select case when h is null then null else greatest(0, floor(extract(epoch from now() - h)))::bigint end;
$$;

-- Lo que dicen las funciones del turno: el turno vigente, quién lo tiene y quién lo pide, con la hora del servidor, las
-- edades en segundos (sin el reloj del aparato) y la época.
create or replace function mesa.turno_json(t mesa.turno, yo text) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'ok', true,
    'turno', t.numero,
    'tuyo', t.dispositivo is not null and t.dispositivo = yo,
    'libre', t.dispositivo is null,
    'tiene', case when t.dispositivo is null then null else jsonb_build_object(
      'dispositivo', t.dispositivo, 'desde', t.desde,
      'latido', t.latido, 'latido_hace', mesa.hace(t.latido),
      'cola', t.cola, 'cola_desde', t.cola_desde, 'cola_hace', mesa.hace(t.cola_desde), 'editor', t.editor) end,
    'pide', case when t.pide is null then null else jsonb_build_object(
      'dispositivo', t.pide, 'desde', t.pide_desde, 'hace', mesa.hace(t.pide_desde),
      'ultima', coalesce(t.pide_ultima, t.pide_desde), 'ultima_hace', mesa.hace(coalesce(t.pide_ultima, t.pide_desde)),
      'tuyo', t.pide = yo) end,
    'orden', t.orden,
    'version_minima', (select x.version_minima from mesa.ajustes x where x.id),
    'epoca', mesa.epoca(),
    'con_editor', true,   -- esquema 9 (D-567): el latido acepta `editor`; sin esto, la Mesa no lo manda (un servidor anterior no lo conoce)
    'hora', now());
$$;

-- El timbre (esquema 16, D-1052): avisa al momento de que hay algo nuevo a quien esté oyendo. Manda al canal privado `mesa` del tiempo
-- real el suceso `cambio` con el último número de orden y nada más: ni un dato, ni un nombre, ni de qué aparato viene. Es un mensaje,
-- nunca una tabla publicada, y sale cuando la escritura se confirma (si se deshace, no suena). Solo ahorra la espera: lo nuevo se baja
-- con `mesa_bajar`, y quien se lo pierda lo baja igual la próxima vez. Quién lo oye: las políticas `mesa_timbre_…`, al final.
--   · Un fallo suyo no rompe la escritura: se queda aquí, apuntado una vez al día (`timbre_fallo`), y no espera más de medio segundo
--     por cada cosa (con la tabla cogida por otro, un par de segundos en total). Lo único que no puede parar es el tope de 8 segundos de
--     toda la llamada: si la escritura ya iba por ahí, se deshace entera y la Mesa la repite, como con cualquier corte.
--   · `realtime.send` se calla sus propios fallos, así que se mira si el mensaje está (por su número: la hora la pone Supabase, y
--     según su versión es la de ahora o la de cuando empezó la escritura).
--   · Supabase guarda los mensajes por días, y el hueco de cada día lo abre cuando alguien se conecta. Sin el de hoy no hay nadie
--     oyendo: no se manda y no es un fallo. Un hueco que no se entiende cuenta como bueno: ante la duda, suena.
create or replace function mesa.timbre(p_orden bigint) returns void
  language plpgsql volatile set search_path = '' set lock_timeout = '500ms' as $$
declare
  v_ya timestamp := timezone('utc', clock_timestamp());
begin
  if (select c.relkind = 'p' from pg_catalog.pg_class c where c.oid = 'realtime.messages'::regclass) and not exists (
    select 1 from pg_catalog.pg_inherits i join pg_catalog.pg_class c on c.oid = i.inhrelid,
      lateral regexp_match(pg_catalog.pg_get_expr(c.relpartbound, c.oid), '^FOR VALUES FROM \(''([0-9: .-]+)''\) TO \(''([0-9: .-]+)''\)$') d
     where i.inhparent = 'realtime.messages'::regclass and (d is null or (v_ya >= d[1]::timestamp and v_ya < d[2]::timestamp))) then
    return;
  end if;
  perform realtime.send(jsonb_build_object('orden', p_orden), 'cambio', 'mesa', true);
  if not exists (select 1 from realtime.messages m where m.topic = 'mesa' and m.extension = 'broadcast' and m.private
                    and m.inserted_at >= timezone('utc', now()) and m.payload ->> 'orden' = p_orden::text) then
    raise exception 'realtime.send no ha dejado el mensaje';
  end if;
exception when others then
  begin
    if not exists (select 1 from mesa.actividad a where a.tipo = 'timbre_fallo' and a.hora > now() - interval '1 day') then
      perform mesa.apuntar('timbre_fallo', null, jsonb_build_object('codigo', sqlstate, 'error', left(sqlerrm, 200)));
    end if;
  exception when others then null;
  end;
end $$;

revoke all on function mesa.version_num(text), mesa.app_ok(text), mesa.epoca(), mesa.rechazo(text, integer, text, jsonb),
  mesa.apuntar(text, text, jsonb), mesa.rechazar(text, text, jsonb, jsonb), mesa.ajeno(text, text), mesa.sin_codigo(text, text), mesa.puerta(text, text), mesa.validar(text, text),
  mesa.hace(timestamptz), mesa.turno_json(mesa.turno, text), mesa.timbre(bigint), mesa.actividad_fija() from public, anon, authenticated, service_role;

-- ───────────────────────── El turno, en dos fases ─────────────────────────
-- El que llega la pide (`mesa_turno_pedir`); el que la tiene lo ve en su latido (`mesa_turno_latido`), sube su cola y la
-- suelta (`mesa_turno_soltar`); el que llega la reclama (`mesa_turno_reclamar`). Si el que la tiene no contesta, Kevin decide
-- quitársela (`forzar`): desde ese momento el turno viejo ya no escribe, y queda apuntado.

-- Pedir la Mesa: apunta quién la pide y desde cuándo (pedirla otra vez no cambia ese «desde», pero sí `ultima`: quien la
-- tiene sabe así si quien la pidió sigue esperando). No cambia quién la tiene. Sirve también para ver el turno: quien ya la
-- tiene recibe `tuyo` y su número.
create or replace function public.mesa_turno_pedir(dispositivo text, app text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_pedir.dispositivo;
  v_err jsonb;
  t mesa.turno;
begin
  v_err := mesa.puerta('mesa_turno_pedir', v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_turno_pedir.app);
  if v_err is not null then
    return mesa.rechazar('mesa_turno_pedir', v_yo, v_err, jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(mesa_turno_pedir.app))));
  end if;
  select * into t from mesa.turno where id for update;
  if t.dispositivo is distinct from v_yo then
    update mesa.turno
       set pide = v_yo, pide_desde = case when pide = v_yo then pide_desde else now() end, pide_ultima = now()
     where id returning * into t;
  end if;
  return mesa.turno_json(t, v_yo);
end $$;

-- Dejar de pedirla (esquema 9, varias ventanas lote 5: D-566): «Cancelar» de «<A> no contesta». Quita la petición solo si es de
-- quien la retira (la de otro no se toca): quien tiene la Mesa ya no la cede por ella. La misma respuesta que ver, sin `total`.
create or replace function public.mesa_turno_no_pedir(dispositivo text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_no_pedir.dispositivo;
  t mesa.turno;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_turno_no_pedir', v_yo);
  if v_err is not null then return v_err; end if;
  if v_yo is null or v_yo !~ '^[A-Za-z0-9_-]{8,64}$' then
    return mesa.rechazar('mesa_turno_no_pedir', v_yo, mesa.rechazo('forma', 400, 'dispositivo no válido: de 8 a 64 letras, cifras, - o _'));
  end if;
  update mesa.turno set pide = null, pide_desde = null, pide_ultima = null where id and pide = v_yo;
  select * into t from mesa.turno where id;
  return mesa.turno_json(t, v_yo);
end $$;

-- Ver la Mesa sin pedirla (esquema 3, lote 3 del traspaso): quien abre la Mesa mira quién la tiene antes de pedirla («La Mesa
-- está abierta en <A> desde <hora>. ¿Usarla aquí?»). La misma respuesta que pedir; no apunta nada (salvo la fila «ajeno» de
-- quien no es Kevin) ni mira la versión de la app (lo miran pedir, latido, reclamar y escribir).
create or replace function public.mesa_turno_ver(dispositivo text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_ver.dispositivo;
  t mesa.turno;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_turno_ver', v_yo);
  if v_err is not null then return v_err; end if;
  if v_yo is null or v_yo !~ '^[A-Za-z0-9_-]{8,64}$' then
    return mesa.rechazar('mesa_turno_ver', v_yo, mesa.rechazo('forma', 400, 'dispositivo no válido: de 8 a 64 letras, cifras, - o _'));
  end if;
  select * into t from mesa.turno where id;
  -- `total`: cuántos registros vivos hay arriba (el «N de M» de la pantalla de carga, D-262)
  return mesa.turno_json(t, v_yo) || jsonb_build_object('total', (select count(*) from mesa.registros r where r.borrado is null));
end $$;

-- El latido del que tiene la Mesa: su hora (del servidor), cuántos cambios tiene en cola y, desde el primer latido con cola
-- sin vaciar, desde cuándo. La respuesta trae la petición pendiente, si hay (`pide`). Esquema 9 (D-567): `editor`, si tiene el
-- editor abierto con cambios sin aplicar; con valor por defecto (null: no lo dice), así una Mesa anterior y el iPhone llaman igual.
-- La firma de antes (sin `editor`) se quita: con las dos, la API no sabría cuál llamar.
drop function if exists public.mesa_turno_latido(text, bigint, text, integer);
create or replace function public.mesa_turno_latido(dispositivo text, turno bigint, app text, cola integer, editor boolean default null) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_latido.dispositivo;
  v_turno bigint := mesa_turno_latido.turno;
  v_cola integer := mesa_turno_latido.cola;
  v_det jsonb := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(mesa_turno_latido.app), 'turno', mesa_turno_latido.turno));
  v_err jsonb;
  t mesa.turno;
begin
  v_err := mesa.puerta('mesa_turno_latido', v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_turno_latido.app);
  if v_err is null and (v_turno is null or v_cola is null or v_cola < 0) then v_err := mesa.rechazo('forma', 400, 'turno y cola: dos números'); end if;
  if v_err is not null then return mesa.rechazar('mesa_turno_latido', v_yo, v_err, v_det); end if;
  select * into t from mesa.turno where id for update;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar('mesa_turno_latido', v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  update mesa.turno
     set latido = now(), cola = v_cola, cola_desde = case when v_cola > 0 then coalesce(cola_desde, now()) end,
         editor = mesa_turno_latido.editor
   where id returning * into t;
  return mesa.turno_json(t, v_yo);
end $$;

-- La firma de antes no tenía `forzar`: fuera, para que no queden dos.
drop function if exists public.mesa_turno_reclamar(text, bigint, text);

-- Reclamar la Mesa. Si ya es de este ordenador, la conserva tal cual (sea cual sea `visto`). Sin `forzar`: solo si está libre;
-- si la tiene otro, rechazo `turno`. Con `forzar` (lo decide Kevin: «¿Usarla aquí?»): `visto` tiene que ser el turno vigente
-- (si no, `turno_cambiado`: alguien la reclamó desde que se vio) y se la quita a quien la tenga, que ya no escribe. El número
-- sube y la petición de quien la reclama se borra. `orden` es el último número de orden confirmado: hay que haber bajado hasta
-- ahí antes de escribir. Cada cambio de dueño deja una fila `turno_reclamado`; quitársela a otro, además `turno_forzado` (con
-- su latido y su cola); el primer reclamo de un ordenador, además `dispositivo_nuevo`.
create or replace function public.mesa_turno_reclamar(dispositivo text, visto bigint, app text, forzar boolean default false) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_reclamar.dispositivo;
  v_visto bigint := mesa_turno_reclamar.visto;
  v_forzar boolean := coalesce(mesa_turno_reclamar.forzar, false);
  v_det jsonb := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(mesa_turno_reclamar.app), 'visto', mesa_turno_reclamar.visto,
                                                      'forzar', coalesce(mesa_turno_reclamar.forzar, false)));
  v_err jsonb;
  v_nuevo boolean;
  t mesa.turno;
  t0 mesa.turno;
begin
  v_err := mesa.puerta('mesa_turno_reclamar', v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_turno_reclamar.app);
  if v_err is null and v_visto is null then v_err := mesa.rechazo('forma', 400, 'visto: el número de turno que se vio'); end if;
  if v_err is not null then return mesa.rechazar('mesa_turno_reclamar', v_yo, v_err, v_det); end if;
  select * into t from mesa.turno where id for update;
  if t.dispositivo = v_yo then return mesa.turno_json(t, v_yo); end if;
  if t.dispositivo is not null and not v_forzar then
    return mesa.rechazar('mesa_turno_reclamar', v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero),
                   jsonb_build_object('turno', t.numero, 'dispositivo', t.dispositivo)), v_det);
  end if;
  if v_forzar and t.numero <> v_visto then
    return mesa.rechazar('mesa_turno_reclamar', v_yo,
      mesa.rechazo('turno_cambiado', 409, format('el turno ha cambiado (ahora %s): vuelve a pedirla', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  t0 := t;
  update mesa.turno
     set numero = numero + 1, dispositivo = v_yo, desde = now(), latido = now(), cola = 0, cola_desde = null, editor = null,
         pide = case when pide = v_yo then null else pide end,
         pide_desde = case when pide = v_yo then null else pide_desde end,
         pide_ultima = case when pide = v_yo then null else pide_ultima end
   where id returning * into t;
  perform mesa.apuntar('turno_reclamado', v_yo, jsonb_build_object('turno', t.numero, 'antes', t0.dispositivo,
    'forzado', t0.dispositivo is not null, 'app', mesa.app_ok(mesa_turno_reclamar.app)));
  if t0.dispositivo is not null then
    perform mesa.apuntar('turno_forzado', v_yo, jsonb_build_object('turno', t.numero, 'antes', t0.dispositivo, 'turno_antes', t0.numero,
      'latido', t0.latido, 'latido_hace', mesa.hace(t0.latido), 'cola', t0.cola, 'cola_desde', t0.cola_desde));
  end if;
  insert into mesa.dispositivos (dispositivo, usuario) values (v_yo, auth.uid())
  on conflict (dispositivo) do nothing returning true into v_nuevo;
  if v_nuevo then
    perform mesa.apuntar('dispositivo_nuevo', v_yo, jsonb_build_object('turno', t.numero, 'antes', t0.dispositivo));
  else   -- un aparato que Kevin no reconoció vuelve a coger la Mesa (D-298): otro aviso, una vez por vuelta; Kevin decide otra vez
    update mesa.dispositivos d set rechazado = null where d.dispositivo = v_yo and d.rechazado is not null returning true into v_nuevo;
    if v_nuevo then
      perform mesa.apuntar('dispositivo_nuevo', v_yo, jsonb_build_object('turno', t.numero, 'antes', t0.dispositivo, 'vuelve', true));
    end if;
  end if;
  return mesa.turno_json(t, v_yo);
end $$;

-- Soltar la Mesa: solo quien la tiene, con su número. Queda libre (con el mismo número) para quien la pidió. No mira la
-- versión de la app: soltar siempre es seguro.
create or replace function public.mesa_turno_soltar(dispositivo text, turno bigint) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_turno_soltar.dispositivo;
  v_turno bigint := mesa_turno_soltar.turno;
  t mesa.turno;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_turno_soltar', v_yo);
  if v_err is not null then return v_err; end if;
  if v_yo is null or v_yo !~ '^[A-Za-z0-9_-]{8,64}$' or v_turno is null then
    return mesa.rechazar('mesa_turno_soltar', v_yo, mesa.rechazo('forma', 400, 'dispositivo y turno'));
  end if;
  select * into t from mesa.turno where id for update;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar('mesa_turno_soltar', v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)),
      jsonb_build_object('turno', v_turno));
  end if;
  update mesa.turno set dispositivo = null, desde = null, latido = null, cola = null, cola_desde = null, editor = null
   where id returning * into t;
  return mesa.turno_json(t, v_yo);
end $$;

-- ───────────────────────── Escribir y bajar ─────────────────────────

-- La firma de antes no tenía `reescanear`: fuera, para que no queden dos.
drop function if exists public.mesa_escribir(text, bigint, text, jsonb);

-- Un lote de cambios: [{almacen, clave, base, valor}]. `base` es la versión del registro sobre la que se hizo el cambio
-- (null o 0: un registro nuevo); `valor` nulo es un borrado (lápida), y tiene que venir siempre (un `valor` que falta no se
-- toma por borrado). `reescanear`: el lote sale de volver a recorrer un almacén entero (marca del diario); con ella, cualquier
-- borrado del lote deja una fila `borrado_masivo`.
-- Topes (rechazo `tope`, HTTP 413 en el cuerpo): 500 cambios, 2 MB por valor y 4 MB el lote entero, medidos como
-- `octet_length(valor::text)`.
-- Rechaza el lote entero (nada escrito, una fila `rechazo`): sin permiso (`permiso`, fila `ajeno`), mal formado o con un
-- registro repetido (`forma`), un tope pasado (`tope`), app más vieja que la mínima (`app`), turno que no es el vigente
-- (`turno`).
-- Cada cambio, por orden: `ok` (escrito: versión y número de orden nuevos), `igual` (nada que hacer: ya tiene ese valor, sea
-- cual sea la base, o se borra lo que no está vivo; así repetir un lote cuya respuesta se perdió no choca) o `choque` (su base
-- no es la última: dice cuál es, si está borrado, su número de orden y el dispositivo y turno que la escribieron; deja una
-- fila `choque`).
-- Antes de pisar un registro vivo, su valor pasa al historial: siempre si lo escribió otro dispositivo u otro turno, o si se
-- borra; si lo escribió este mismo dispositivo en este turno, solo si el último guardado de ese registro tiene más de 5
-- minutos. Más de 20 borrados en un lote (o alguno en un lote `reescanear`) dejan una fila `borrado_masivo`.
create or replace function public.mesa_escribir(dispositivo text, turno bigint, app text, cambios jsonb, reescanear boolean default false)
  returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_cambios constant integer := 500;        -- cambios por lote
  c_valor   constant integer := 2097152;    -- 2 MB por valor
  c_lote    constant integer := 4194304;    -- 4 MB el lote
  v_yo text := mesa_escribir.dispositivo;
  v_turno bigint := mesa_escribir.turno;
  v_app text := mesa_escribir.app;
  v_cambios jsonb := mesa_escribir.cambios;
  v_resc boolean := coalesce(mesa_escribir.reescanear, false);
  v_fn constant text := 'mesa_escribir';
  v_err jsonb;
  v_det jsonb;
  t mesa.turno;
  r mesa.registros;
  c jsonb;
  i integer := 0;
  v_alm text;
  v_cla text;
  v_base bigint;
  v_val jsonb;
  v_tam bigint;
  v_ord bigint;
  v_n integer;
  v_res jsonb[] := '{}';                    -- un arreglo de Postgres crece en su sitio; un jsonb se copiaría entero en cada vuelta
  v_choques jsonb[] := '{}';
  v_nchoques integer := 0;
  v_borrados integer := 0;
  v_por_alm jsonb := '{}'::jsonb;
  v_muestra jsonb[] := '{}';
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_det := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(v_app), 'turno', v_turno, 'reescanear', v_resc,
                              'cambios', case when jsonb_typeof(v_cambios) = 'array' then jsonb_array_length(v_cambios) end));
  v_err := mesa.validar(v_yo, v_app);
  if v_err is null and v_turno is null then v_err := mesa.rechazo('forma', 400, 'falta el turno'); end if;
  if v_err is null and jsonb_typeof(v_cambios) is distinct from 'array' then v_err := mesa.rechazo('forma', 400, 'cambios: una lista'); end if;
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err, v_det); end if;
  v_n := jsonb_array_length(v_cambios);
  if v_n = 0 then return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400, 'cambios: la lista está vacía'), v_det); end if;
  if v_n > c_cambios then
    v_det := v_det || jsonb_build_object('tope', 'cambios', 'maximo', c_cambios, 'tiene', v_n);
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, format('como mucho %s cambios por lote', c_cambios),
      jsonb_build_object('tope', 'cambios', 'maximo', c_cambios, 'tiene', v_n)), v_det);
  end if;
  v_tam := octet_length(v_cambios::text);
  if v_tam > c_lote then
    v_det := v_det || jsonb_build_object('tope', 'lote', 'maximo', c_lote, 'tiene', v_tam);
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, 'como mucho 4 MB por lote',
      jsonb_build_object('tope', 'lote', 'maximo', c_lote, 'tiene', v_tam)), v_det);
  end if;
  -- Primero la forma de todo el lote: un rechazo no deja nada a medias.
  for c in select e from jsonb_array_elements(v_cambios) e loop
    i := i + 1;
    if jsonb_typeof(c) is distinct from 'object' or jsonb_typeof(c -> 'almacen') is distinct from 'string'
       or jsonb_typeof(c -> 'clave') is distinct from 'string' or not (c ? 'valor')
       or (c ? 'base' and jsonb_typeof(c -> 'base') not in ('null', 'number'))
       or (c ->> 'almacen') !~ '^[a-z][a-z0-9_]{0,39}$' or char_length(c ->> 'clave') not between 1 and 512
       or (jsonb_typeof(c -> 'base') = 'number' and (c ->> 'base') !~ '^[0-9]{1,15}$') then
      return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400,
        format('cambio %s mal formado: {almacen (a-z), clave (1–512), base (entero ≥ 0 o null), valor}', i),
        jsonb_build_object('indice', i)), v_det || jsonb_build_object('indice', i));
    end if;
    v_tam := octet_length((c -> 'valor')::text);
    if v_tam > c_valor then
      v_det := v_det || jsonb_build_object('tope', 'valor', 'maximo', c_valor, 'tiene', v_tam,
                                           'almacen', c ->> 'almacen', 'clave', left(c ->> 'clave', 120));
      return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, format('el valor de %s/%s pasa de 2 MB', c ->> 'almacen', left(c ->> 'clave', 60)),
        jsonb_build_object('tope', 'valor', 'maximo', c_valor, 'tiene', v_tam, 'almacen', c ->> 'almacen', 'clave', c ->> 'clave')), v_det);
    end if;
  end loop;
  if (select count(distinct (e ->> 'almacen', e ->> 'clave')) from jsonb_array_elements(v_cambios) e) <> v_n then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400, 'cambios: un registro repetido en el lote'), v_det);
  end if;

  -- El turno bloqueado hasta el final: nadie más da números de orden mientras tanto.
  select * into t from mesa.turno where id for update;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar(v_fn, v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  v_ord := t.orden;

  for c in select e from jsonb_array_elements(v_cambios) e loop
    v_alm := c ->> 'almacen';
    v_cla := c ->> 'clave';
    v_base := case when jsonb_typeof(c -> 'base') = 'number' then (c ->> 'base')::bigint else 0 end;   -- null o falta: 0, nuevo
    v_val := case when jsonb_typeof(c -> 'valor') = 'null' then null else c -> 'valor' end;
    select * into r from mesa.registros x where x.almacen = v_alm and x.clave = v_cla for update;
    if not found then
      if v_base <> 0 then
        v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'choque', 'ultima', 0, 'borrado', false,
                                             'orden', null, 'dispositivo', null, 'turno', null);
        v_nchoques := v_nchoques + 1;
        if v_nchoques <= 50 then v_choques := v_choques || jsonb_build_object('almacen', v_alm, 'clave', left(v_cla, 120), 'base', v_base, 'ultima', 0); end if;
      elsif v_val is null then
        v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'igual', 'version', 0);
      else
        v_ord := v_ord + 1;
        insert into mesa.registros (almacen, clave, valor, version, orden, app, dispositivo, hora, borrado, turno, usuario)
        values (v_alm, v_cla, v_val, 1, v_ord, v_app, v_yo, now(), null, v_turno, auth.uid());
        v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'ok', 'version', 1, 'orden', v_ord);
      end if;
    elsif (v_val is null and r.valor is null) or v_val = r.valor then
      -- Ya está como se pide, sea cual sea la base: repetir un lote cuya respuesta se perdió no choca consigo mismo.
      v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'igual', 'version', r.version);
    elsif not (v_base = r.version or (r.valor is null and v_base = 0)) then
      -- Su base no es la última (un registro vivo solo se pisa con su versión; una lápida, también como nuevo).
      v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'choque', 'ultima', r.version,
                                           'borrado', r.valor is null, 'orden', r.orden, 'dispositivo', r.dispositivo, 'turno', r.turno);
      v_nchoques := v_nchoques + 1;
      if v_nchoques <= 50 then
        v_choques := v_choques || jsonb_build_object('almacen', v_alm, 'clave', left(v_cla, 120), 'base', v_base, 'ultima', r.version,
                                                     'de', r.dispositivo, 'turno_de', r.turno);
      end if;
    else
      if r.valor is not null and (v_val is null or r.dispositivo is distinct from v_yo or r.turno is distinct from v_turno or not exists (
            select 1 from mesa.historial h where h.almacen = v_alm and h.clave = v_cla and h.guardada > now() - interval '5 minutes')) then
        insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora, turno, usuario)
        values (r.almacen, r.clave, r.valor, r.version, r.orden, r.app, r.dispositivo, r.hora, r.turno, r.usuario);
      end if;
      v_ord := v_ord + 1;
      update mesa.registros x
         set valor = v_val, version = r.version + 1, orden = v_ord, app = v_app, dispositivo = v_yo, hora = now(),
             borrado = case when v_val is null then now() end, turno = v_turno, usuario = auth.uid()
       where x.almacen = v_alm and x.clave = v_cla;
      v_res := v_res || jsonb_build_object('almacen', v_alm, 'clave', v_cla, 'estado', 'ok', 'version', r.version + 1, 'orden', v_ord);
      if v_val is null then
        v_borrados := v_borrados + 1;
        v_por_alm := jsonb_set(v_por_alm, array[v_alm], to_jsonb(coalesce((v_por_alm ->> v_alm)::integer, 0) + 1));
        if v_borrados <= 10 then v_muestra := v_muestra || to_jsonb(v_alm || '/' || left(v_cla, 100)); end if;
      end if;
    end if;
  end loop;

  -- Escribir también es señal de vida del que la tiene.
  update mesa.turno set orden = v_ord, latido = now() where id;

  -- Lo que deja fila: cada choque (los 50 primeros, y cuántos más), un borrado masivo.
  for c in select unnest(v_choques) loop perform mesa.apuntar('choque', v_yo, c || jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(v_app)))); end loop;
  if v_nchoques > 50 then perform mesa.apuntar('choque', v_yo, jsonb_build_object('cuantos', v_nchoques, 'sin_fila', v_nchoques - 50)); end if;
  if v_borrados > 20 or (v_resc and v_borrados > 0) then
    perform mesa.apuntar('borrado_masivo', v_yo, jsonb_strip_nulls(jsonb_build_object('cuantos', v_borrados, 'reescanear', v_resc,
      'almacenes', v_por_alm, 'claves', to_jsonb(v_muestra), 'app', mesa.app_ok(v_app))));
  end if;

  -- Lo de más de 30 días sale del historial (50 filas por llamada: sus valores pesan, y esto corre con el turno bloqueado) y
  -- lo de más de 90 de la actividad (300, filas pequeñas): una escritura nunca se hace lenta.
  delete from mesa.historial where id in (
    select h.id from mesa.historial h where h.guardada < now() - interval '30 days' order by h.guardada limit 50);
  perform set_config('mesa.poda', '1', true);
  delete from mesa.actividad where id in (
    select a.id from mesa.actividad a where a.hora < now() - interval '90 days' order by a.hora limit 300);
  perform set_config('mesa.poda', '', true);
  -- Lo último: avisar a quien esté oyendo, solo si de verdad hay algo nuevo (un lote repetido no avanza nada).
  if v_ord > t.orden then perform mesa.timbre(v_ord); end if;
  return jsonb_build_object('ok', true, 'turno', v_turno, 'orden', v_ord, 'hora', now(), 'epoca', mesa.epoca(), 'resultados', to_jsonb(v_res));
end $$;

-- Bajar lo escrito desde un número de orden (sin incluirlo), por orden: como mucho `limite` registros (de 1 a 500; 500 si no
-- se dice) y unos 4 MB de valores por página (siempre al menos uno). `mas` dice si hay más: se sigue con `desde = hasta`.
-- Cuando no hay más, `hasta` es como poco el contador del turno leído al empezar (`orden`), aunque falte una fila: el bucle
-- termina. Un `desde` mayor que ese contador es un cursor de otra época (rechazo `cursor`). No hace falta el turno.
-- Esquema 15 (D-1043): cada fila dice también quién la escribió (`usuario`, null en lo de antes). Una Mesa de antes no lo mira.
create or replace function public.mesa_bajar(desde bigint, limite integer default 500) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_desde bigint := mesa_bajar.desde;
  v_lim integer := least(greatest(coalesce(mesa_bajar.limite, 500), 1), 500);
  v_cont bigint;
  r mesa.registros;
  v_filas jsonb[] := '{}';
  v_bytes bigint := 0;
  v_tam bigint;
  v_hasta bigint;
  v_mas boolean := false;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_bajar', null);
  if v_err is not null then return v_err; end if;
  if v_desde is null or v_desde < 0 then
    return mesa.rechazar('mesa_bajar', null, mesa.rechazo('forma', 400, 'desde: un número de orden desde 0'));
  end if;
  -- Primero el contador: todo lo que tiene un número hasta él ya está confirmado y lo verá la lectura de abajo.
  select x.orden into v_cont from mesa.turno x where x.id;
  if v_desde > v_cont then
    return mesa.rechazar('mesa_bajar', null, mesa.rechazo('cursor', 409,
      format('ese cursor (%s) es de otra época: el último número es %s; baja desde 0', v_desde, v_cont),
      jsonb_build_object('orden', v_cont)), jsonb_build_object('desde', v_desde, 'orden', v_cont));
  end if;
  v_hasta := v_desde;
  for r in select * from mesa.registros x where x.orden > v_desde order by x.orden limit v_lim loop
    v_tam := coalesce(octet_length(r.valor::text), 0);
    if v_bytes > 0 and v_bytes + v_tam > 4194304 then v_mas := true; exit; end if;
    v_bytes := v_bytes + v_tam;
    v_filas := v_filas || jsonb_build_object('almacen', r.almacen, 'clave', r.clave, 'valor', r.valor, 'version', r.version,
      'orden', r.orden, 'borrado', r.valor is null, 'hora', r.hora, 'app', r.app, 'dispositivo', r.dispositivo, 'turno', r.turno, 'usuario', r.usuario);
    v_hasta := r.orden;
  end loop;
  if not v_mas then v_mas := exists (select 1 from mesa.registros x where x.orden > v_hasta); end if;
  if not v_mas then v_hasta := greatest(v_hasta, v_cont); end if;
  return jsonb_build_object('ok', true, 'filas', to_jsonb(v_filas), 'hasta', v_hasta, 'mas', v_mas,
    'orden', v_cont, 'epoca', mesa.epoca(), 'hora', now());
end $$;

-- ───────────────────────── Leer la actividad ─────────────────────────
-- Las filas con id mayor que `desde`, por orden de id: como mucho `limite` (de 1 a 500; 200 si no se dice). `mas` dice si hay
-- más: se sigue con `desde = hasta`. Los ids se confirman en orden (bloqueo de `mesa.apuntar`): leer «desde N» no se salta
-- ninguna. Solo Kevin; una sesión que no es la suya deja su fila `ajeno`. Las entradas del portal (`auth.audit_log_entries`)
-- no salen: el proyecto no las guarda en la base de datos (`audit_log_disable_postgres`), y activarlo es cambiar su configuración.
-- Esquema 6 (D-299): cada fila dice si ya está vista (`visto`); con `vistos` (un número, 0 la primera vez), además los avisos
-- vistos después de ese número (`vistos`, como mucho 1000, por orden), hasta cuál (`vistos_hasta`) y si hay más (`vistos_mas`).
-- Una Mesa de antes llama sin `vistos` y recibe lo de siempre.
drop function if exists public.mesa_actividad(bigint, integer);
create or replace function public.mesa_actividad(desde bigint default 0, limite integer default 200, vistos bigint default null) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_desde bigint := mesa_actividad.desde;
  v_lim integer := least(greatest(coalesce(mesa_actividad.limite, 200), 1), 500);
  v_vistos bigint := mesa_actividad.vistos;
  v_filas jsonb;
  v_hasta bigint;
  v_r jsonb;
  v_lv jsonb;
  v_vh bigint;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_actividad', null);
  if v_err is not null then return v_err; end if;
  if v_desde is null or v_desde < 0 then
    return mesa.rechazar('mesa_actividad', null, mesa.rechazo('forma', 400, 'desde: un id desde 0'));
  end if;
  if v_vistos is not null and v_vistos < 0 then
    return mesa.rechazar('mesa_actividad', null, mesa.rechazo('forma', 400, 'vistos: un número desde 0'));
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'hora', a.hora, 'tipo', a.tipo, 'usuario', a.usuario, 'sesion', a.sesion,
           'dispositivo', a.dispositivo, 'detalle', a.detalle, 'visto', exists (select 1 from mesa.vistos v where v.aviso = a.id)) order by a.id), '[]'::jsonb), max(a.id)
    into v_filas, v_hasta
    from (select * from mesa.actividad x where x.id > v_desde order by x.id limit v_lim) a;
  v_hasta := coalesce(v_hasta, v_desde);
  v_r := jsonb_build_object('ok', true, 'filas', v_filas, 'hasta', v_hasta,
    'mas', exists (select 1 from mesa.actividad x where x.id > v_hasta), 'epoca', mesa.epoca(), 'hora', now());
  if v_vistos is not null then
    select coalesce(jsonb_agg(v.aviso order by v.n), '[]'::jsonb), max(v.n) into v_lv, v_vh
      from (select * from mesa.vistos y where y.n > v_vistos order by y.n limit 1000) v;
    v_vh := coalesce(v_vh, v_vistos);
    v_r := v_r || jsonb_build_object('vistos', v_lv, 'vistos_hasta', v_vh,
      'vistos_mas', exists (select 1 from mesa.vistos y where y.n > v_vh));
  end if;
  return v_r;
end $$;

-- «Visto» (esquema 6, D-299): los avisos que Kevin quitó en un aparato, para que se quiten en todos. Como mucho 500 de una vez;
-- un id que no existe (o ya podado) no se apunta; uno ya visto, tampoco otra vez; un «aparato nuevo», tampoco (eso lo decide
-- mesa_aparato, D-298). Devuelve hasta dónde llegan los vistos.
create or replace function public.mesa_visto(dispositivo text, avisos bigint[]) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_visto.dispositivo;
  v_av bigint[] := mesa_visto.avisos;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_visto', v_yo);
  if v_err is not null then return v_err; end if;
  if v_yo is null or v_yo !~ '^[A-Za-z0-9_-]{8,64}$' then
    return mesa.rechazar('mesa_visto', null, mesa.rechazo('forma', 400, 'dispositivo no válido: de 8 a 64 letras, cifras, - o _'));
  end if;
  if v_av is null or cardinality(v_av) = 0 or cardinality(v_av) > 500 or exists (select 1 from unnest(v_av) x where x is null or x < 1) then
    return mesa.rechazar('mesa_visto', v_yo, mesa.rechazo('forma', 400, 'avisos: de 1 a 500 ids de la actividad'));
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mesa.vistos', 0));   -- los números se confirman en orden: leer «desde n» no se salta ninguno
  insert into mesa.vistos (aviso, dispositivo)
    select a.id, v_yo from mesa.actividad a where a.id = any (v_av) and a.tipo <> 'dispositivo_nuevo' order by a.id   -- un aparato nuevo, solo con mesa_aparato
  on conflict (aviso) do nothing;
  return jsonb_build_object('ok', true, 'vistos_hasta', coalesce((select max(y.n) from mesa.vistos y), 0), 'epoca', mesa.epoca());
end $$;

-- Un aparato nuevo (esquema 6, D-298): «Es mío» (`es_mio`) lo apunta como suyo; «No lo reconozco», como no suyo y, en la misma
-- transacción, cierra todas las sesiones de la cuenta (también la que llama): al momento, porque `es_dueno()` mira que la
-- sesión siga en `auth.sessions`. En los dos casos sus avisos «aparato nuevo» quedan vistos en todos los aparatos y la decisión
-- queda en la actividad (`aparato_mio` / `aparato_ajeno`, que no son avisos). Un aparato que nunca abrió la Mesa: «forma» (404).
create or replace function public.mesa_aparato(dispositivo text, aparato text, es_mio boolean) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_aparato.dispositivo;
  v_ap text := mesa_aparato.aparato;
  v_mio boolean := mesa_aparato.es_mio;
  v_ses integer := 0;
  v_solto boolean := false;
  v_err jsonb;
begin
  v_err := mesa.puerta('mesa_aparato', v_yo);
  if v_err is not null then return v_err; end if;
  if v_yo is null or v_yo !~ '^[A-Za-z0-9_-]{8,64}$' or v_ap is null or v_ap !~ '^[A-Za-z0-9_-]{8,64}$' then
    return mesa.rechazar('mesa_aparato', v_yo, mesa.rechazo('forma', 400, 'dispositivo o aparato no válido: de 8 a 64 letras, cifras, - o _'));
  end if;
  if v_mio is null then
    return mesa.rechazar('mesa_aparato', v_yo, mesa.rechazo('forma', 400, 'es_mio: sí o no'));
  end if;
  -- «Es mío» se dice desde otro aparato: nunca desde el mismo (su id) ni desde la sesión que lo abrió. Quien tenga la contraseña y el
  -- código podría saltárselo con otra sesión y otro nombre; esto para lo de a mano (la Mesa del intruso enseña su propio aviso).
  if v_mio and (v_ap = v_yo or exists (select 1 from mesa.actividad a where a.tipo = 'dispositivo_nuevo' and a.dispositivo = v_ap
                                          and a.sesion is not null and a.sesion = left((select auth.jwt()) ->> 'session_id', 64))) then
    return mesa.rechazar('mesa_aparato', v_yo, mesa.rechazo('propio', 403, 'un aparato no se confirma a sí mismo: hazlo desde otro'));
  end if;
  -- el turno primero, como mesa_turno_reclamar: las dos quedan en fila (nunca bloqueo mutuo con la fila del aparato)
  perform 1 from mesa.turno where id for update;
  update mesa.dispositivos d
     set reconocido = case when v_mio then now() end, rechazado = case when v_mio then null else now() end
   where d.dispositivo = v_ap;
  if not found then
    return mesa.rechazar('mesa_aparato', v_yo, mesa.rechazo('forma', 404, 'ese aparato nunca abrió la Mesa'));
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mesa.vistos', 0));
  insert into mesa.vistos (aviso, dispositivo)
    select a.id, v_yo from mesa.actividad a where a.tipo = 'dispositivo_nuevo' and a.dispositivo = v_ap order by a.id
  on conflict (aviso) do nothing;
  if not v_mio then
    with fuera as (delete from auth.sessions s where s.user_id = auth.uid() returning 1) select count(*) into v_ses from fuera;
    -- si ese aparato tiene la Mesa, se le quita (como al soltarla): al volver tendrá que reclamarla, y eso avisa otra vez
    update mesa.turno x set dispositivo = null, desde = null, latido = null, cola = null, cola_desde = null, editor = null
     where x.id and x.dispositivo = v_ap returning true into v_solto;
  end if;
  perform mesa.apuntar(case when v_mio then 'aparato_mio' else 'aparato_ajeno' end, v_yo,
    jsonb_strip_nulls(jsonb_build_object('aparato', v_ap, 'sesiones', case when not v_mio then v_ses end, 'solto_mesa', case when v_solto then true end)));
  return jsonb_build_object('ok', true, 'vistos_hasta', coalesce((select max(y.n) from mesa.vistos y), 0), 'epoca', mesa.epoca())
    || case when v_mio then '{}'::jsonb else jsonb_build_object('sesiones', v_ses) end;
end $$;

-- Solo Kevin, con sesión: nada para quien no ha entrado (sin sesión no llega a la función y no deja fila).
revoke all on function public.mesa_turno_ver(text), public.mesa_turno_pedir(text, text), public.mesa_turno_no_pedir(text), public.mesa_turno_latido(text, bigint, text, integer, boolean),
  public.mesa_turno_reclamar(text, bigint, text, boolean), public.mesa_turno_soltar(text, bigint),
  public.mesa_escribir(text, bigint, text, jsonb, boolean), public.mesa_bajar(bigint, integer),
  public.mesa_actividad(bigint, integer, bigint), public.mesa_visto(text, bigint[]), public.mesa_aparato(text, text, boolean) from public, anon;
grant execute on function public.mesa_turno_ver(text), public.mesa_turno_pedir(text, text), public.mesa_turno_no_pedir(text), public.mesa_turno_latido(text, bigint, text, integer, boolean),
  public.mesa_turno_reclamar(text, bigint, text, boolean), public.mesa_turno_soltar(text, bigint),
  public.mesa_escribir(text, bigint, text, jsonb, boolean), public.mesa_bajar(bigint, integer),
  public.mesa_actividad(bigint, integer, bigint), public.mesa_visto(text, bigint[]), public.mesa_aparato(text, text, boolean) to authenticated;

-- ───────────────────────── El portal en «Avisos» (esquema 5, D-278) ─────────────────────────
-- Supabase no guarda su registro de auditoría en la base (`audit_log_disable_postgres`) y un código mal no deja rastro; sí cada
-- entrada (una fila en `auth.sessions`, con su navegador) y cada código pedido (una en `auth.one_time_tokens`). Dos disparadores
-- lo apuntan en `mesa.actividad`, que solo lee Kevin con su código (`mesa_actividad`) y la Mesa enseña en «Avisos»:
--   portal_aparato_nuevo  una cuenta del portal (miembro de algún cliente) entra desde un navegador y sistema que no había usado
--                         (`primera`: su primera entrada); el aparato es «navegador · sistema», sin IP ni correo
--   portal_no_miembro     entra una cuenta que no es de Kevin ni miembro de ningún cliente
--   portal_codigos        5 códigos pedidos para una cuenta en una hora (y cada 5 más), también para la de Kevin
--   portal_fallo          el disparador falló: la entrada sigue igual (nunca se para por esto)
-- Las entradas de Kevin no avisan aquí: la Mesa ya avisa de «La Mesa se abrió en un aparato nuevo».

create table if not exists mesa.portal_aparatos (
  usuario uuid not null,
  aparato text not null check (char_length(aparato) <= 60),
  primera timestamptz not null default now(),
  primary key (usuario, aparato)
);
create table if not exists mesa.portal_codigos (
  id      bigint generated always as identity primary key,
  usuario uuid not null,
  hora    timestamptz not null default now()
);
create index if not exists portal_codigos_usuario on mesa.portal_codigos (usuario, hora);
revoke all on mesa.portal_aparatos, mesa.portal_codigos from public, anon, authenticated, service_role;
revoke all on sequence mesa.portal_codigos_id_seq from public, anon, authenticated, service_role;
alter table mesa.portal_aparatos enable row level security;
alter table mesa.portal_codigos  enable row level security;

-- «Safari · iPhone»: el navegador y el sistema de una cabecera User-Agent, sin versión ni nada que identifique a nadie.
create or replace function mesa.aparato_de(ua text) returns text
  language sql immutable set search_path = '' as $$
  select (case when ua ~* 'edg/' then 'Edge' when ua ~* 'firefox|fxios' then 'Firefox' when ua ~* 'crios|chrome' then 'Chrome'
               when ua ~* 'safari' then 'Safari' else 'Otro navegador' end) || ' · ' ||
         (case when ua ~* 'iphone' then 'iPhone' when ua ~* 'ipad' then 'iPad' when ua ~* 'android' then 'Android'
               when ua ~* 'mac os x|macintosh' then 'Mac' when ua ~* 'windows' then 'Windows' when ua ~* 'linux' then 'Linux'
               else 'otro sistema' end);
$$;

-- Quién es una cuenta, para el aviso: su nombre de miembro y los clientes que ve (sin correo); si es la de Kevin.
create or replace function mesa.portal_quien(u uuid) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'nombre', (select left(min(m.nombre), 60) from public.miembros m where m.user_id = u),
    'clientes', coalesce((select jsonb_agg(x.nombre order by x.nombre) from (select distinct left(c.nombre, 80) as nombre
                  from public.miembros m join public.clientes c on c.id = m.cliente_id where m.user_id = u limit 20) x), '[]'::jsonb),
    'dueno', exists (select 1 from public.duenos d where d.user_id = u));
$$;

-- Una fila de actividad que no viene de una llamada de la Mesa (no hay auth.uid() en un disparador de Supabase Auth).
create or replace function mesa.portal_apuntar(p_tipo text, p_usuario uuid, p_sesion text, p_det jsonb) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('mesa.actividad', 0));
  insert into mesa.actividad (tipo, usuario, sesion, detalle)
  values (p_tipo, p_usuario, left(p_sesion, 64), coalesce(p_det, '{}'::jsonb));
end $$;

create or replace function mesa.portal_sesion() returns trigger
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_q jsonb; v_ap text; v_primera boolean;
begin
  begin
    v_q := mesa.portal_quien(new.user_id);
    if (v_q ->> 'dueno')::boolean then return null; end if;
    v_ap := mesa.aparato_de(coalesce(new.user_agent, ''));
    if jsonb_array_length(v_q -> 'clientes') = 0 then
      perform mesa.portal_apuntar('portal_no_miembro', new.user_id, new.id::text, jsonb_build_object('aparato', v_ap));
      return null;
    end if;
    v_primera := not exists (select 1 from mesa.portal_aparatos a where a.usuario = new.user_id);
    insert into mesa.portal_aparatos (usuario, aparato) values (new.user_id, v_ap) on conflict do nothing;
    if found then
      perform mesa.portal_apuntar('portal_aparato_nuevo', new.user_id, new.id::text,
        (v_q - 'dueno') || jsonb_build_object('aparato', v_ap, 'primera', v_primera));
    end if;
  exception when others then
    begin
      perform mesa.portal_apuntar('portal_fallo', new.user_id, null, jsonb_build_object('donde', 'entrada', 'error', left(sqlerrm, 200)));
    exception when others then null;
    end;
  end;
  return null;
end $$;

create or replace function mesa.portal_codigo() returns trigger
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n integer;
begin
  begin
    if new.user_id is null then return null; end if;
    insert into mesa.portal_codigos (usuario) values (new.user_id);
    delete from mesa.portal_codigos c where c.usuario = new.user_id and c.hora < now() - interval '2 hours';
    select count(*) into v_n from mesa.portal_codigos c where c.usuario = new.user_id and c.hora > now() - interval '1 hour';
    if v_n >= 5 and v_n % 5 = 0 then
      perform mesa.portal_apuntar('portal_codigos', new.user_id, null, mesa.portal_quien(new.user_id) || jsonb_build_object('n', v_n));
    end if;
  exception when others then
    begin
      perform mesa.portal_apuntar('portal_fallo', new.user_id, null, jsonb_build_object('donde', 'codigo', 'error', left(sqlerrm, 200)));
    exception when others then null;
    end;
  end;
  return null;
end $$;

-- Los aparatos que ya tienen sesión cuentan como vistos: al aplicar, nadie avisa de golpe de todas las cuentas de siempre.
insert into mesa.portal_aparatos (usuario, aparato, primera)
select s.user_id, mesa.aparato_de(coalesce(s.user_agent, '')), min(s.created_at)
  from auth.sessions s group by 1, 2
on conflict do nothing;

drop trigger if exists mesa_portal_sesion on auth.sessions;
create trigger mesa_portal_sesion after insert on auth.sessions for each row execute function mesa.portal_sesion();
drop trigger if exists mesa_portal_codigo on auth.one_time_tokens;
create trigger mesa_portal_codigo after insert on auth.one_time_tokens for each row execute function mesa.portal_codigo();
revoke all on function mesa.aparato_de(text), mesa.portal_quien(uuid), mesa.portal_apuntar(text, uuid, text, jsonb),
  mesa.portal_sesion(), mesa.portal_codigo() from public, anon, authenticated, service_role;

-- ───────────────────────── Los avisos del iPhone (esquema 7, lote 5 de «Mesa 6.0») ─────────────────────────
-- Avisos nativos en el iPhone de Kevin (Web Push declarativo de iOS 18.4, a la app de la pantalla de inicio). Los manda la
-- función `avisos` (servidor/funciones/avisos.ts): en la pasada de cada minuto (`…/avisos/tic`, la tarea que pone
-- `tools/web.mjs avisos-tarea`) y al llegar el aviso automático de Zernio (`…/avisos/zernio`). El contrato, en
-- .claude/rediseno/mesa-60/scripts/lote-5/contrato.md (fuera de git).
--   avisos_aparatos  cada suscripción de un aparato (su `endpoint` de Apple y sus claves); un 404/410 del servicio la apaga
--   avisos_lista     una fila: la lista que calcula la Mesa (`M.avisos.lista`); la pone, entera, la Mesa que tiene el turno
--   avisos_enviados  cada aviso ya mandado, por su clave `k` (60 días): nunca sale dos veces
--   zernio_eventos   lo que avisó Zernio (`post.failed`, `post.partial` y, desde el esquema 11, `post.published`), una vez por evento (60 días)
--   avisos_cursor    hasta dónde se leyó el portal (aprobaciones y comentarios ya avisados) y quién hace la pasada
--   avisos_config    la clave pública VAPID (la pone `tools/web.mjs avisos`; la privada solo es secreto de la función)
-- Para la sesión de Kevin, con las comprobaciones de siempre (`mesa.puerta` y `mesa.validar`, con su
-- dispositivo y la versión mínima): su aparato, la lista (además con el turno de la Mesa), la clave pública, «Probar aviso» y lo
-- que dijo Zernio. Para la función, solo `service_role`: la pasada (`mesa_avisos_tic`), lo hecho (`mesa_avisos_hecho`) y
-- guardar un evento de Zernio (`mesa_zernio_guardar`). Del portal solo se leen `aprobaciones`, `comentarios` y
-- `comentarios_sesion`, sin tocarlos. Sin pg_cron aquí: la poda de 60 días la hacen las propias funciones.
-- Un `endpoint` solo de `https://*.push.apple.com/`; en el proyecto de pruebas, también el del servicio simulado (`push-falso`),
-- que abre `mesa.avisos_pruebas` (la crea servidor/avisos-pruebas.sql, nunca este archivo; `tools/web.mjs avisos real` no sigue
-- si el real la tiene).

create table if not exists mesa.avisos_aparatos (
  endpoint    text primary key check (char_length(endpoint) between 20 and 2048),
  dispositivo text not null check (dispositivo ~ '^[A-Za-z0-9_-]{8,64}$'),   -- el de mesa.dispositivos (la Mesa de ese aparato)
  p256dh      text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),         -- 65 bytes (punto P-256 sin comprimir), base64url
  auth        text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),            -- 16 bytes, base64url
  creado      timestamptz not null default now(),
  puesto      timestamptz not null default now(),                           -- la última vez que la Mesa lo dio de alta
  ultimo_ok   timestamptz,                                                  -- el último aviso que el servicio aceptó
  fallos      integer not null default 0 check (fallos >= 0),               -- errores seguidos del servicio (no 404/410)
  activo      boolean not null default true,                                -- un 404/410 lo apaga; darlo de alta otra vez, lo enciende
  probar      timestamptz,                                                  -- un «Probar aviso» en cola (mesa_avisos_probar)
  sesion      uuid                                                          -- la sesión con que se dio de alta: cerrada, no recibe
);
alter table mesa.avisos_aparatos add column if not exists sesion uuid;   -- (revisión de seguridad del lote 5, M1)
create table if not exists mesa.avisos_lista (
  id          boolean primary key default true check (id),
  valor       jsonb not null,
  huella      text not null check (huella ~ '^[0-9a-f]{64}$'),
  puesta      timestamptz not null default now(),
  dispositivo text check (dispositivo is null or dispositivo ~ '^[A-Za-z0-9_-]{8,64}$')   -- la Mesa que la puso
);
create table if not exists mesa.avisos_enviados (
  k       text primary key check (char_length(k) between 1 and 300),
  enviado timestamptz not null default now()
);
create index if not exists avisos_enviados_hora on mesa.avisos_enviados (enviado);
create table if not exists mesa.zernio_eventos (
  id         text primary key check (id ~ '^[A-Za-z0-9_.:-]{1,100}$'),      -- el del evento de Zernio: sus reintentos no repiten
  n          bigint generated always as identity unique,                    -- el orden en que llegaron (mesa_zernio_eventos desde n)
  evento     text not null constraint zernio_eventos_evento_check check (evento in ('post.failed', 'post.partial', 'post.published')),
  post       text check (post is null or post ~ '^[A-Za-z0-9_-]{1,64}$'),  -- el id del post en Zernio
  metadata   jsonb check (metadata is null or (jsonb_typeof(metadata) = 'object' and octet_length(metadata::text) <= 2048)),
  programada timestamptz,                                                   -- su scheduledFor
  error      text check (error is null or char_length(error) <= 500),
  categoria  text check (categoria is null or categoria ~ '^[a-z_]{1,60}$'),
  hora       timestamptz not null default now(),                            -- la del evento (si Zernio no la dice, la de llegada)
  firma      text check (firma is null or firma ~ '^[0-9a-f]{12}$'),       -- la del caption que traía (para casarlo sin metadata)
  mesa       text check (mesa is null or char_length(mesa) <= 210),        -- «<tablero>|<slot>» si se casó (una historia, nunca)
  recibido   timestamptz not null default now(),
  avisado    timestamptz,                                                   -- ya se avisó (o se decidió no avisar)
  omitido    boolean not null default false                                 -- no se avisó: «fallo» apagado o llegó tarde
);
-- La que ya existe (esquema 7 a 10) lleva el CHECK de antes, sin nombre: se quita el CHECK de su columna `evento` (solo de ella),
-- buscado en `pg_constraint`, y se pone el nuevo con su nombre (esquema 11, D-648: también `post.published`). Vale aplicarlo otra
-- vez: si ya admite `post.published`, no se toca la tabla (sin bloquearla; revisión de seguridad, B4).
do $$
declare r record;
begin
  if exists (select 1 from pg_constraint c where c.conrelid = 'mesa.zernio_eventos'::regclass and c.contype = 'c'
              and c.conname = 'zernio_eventos_evento_check' and pg_get_constraintdef(c.oid) like '%post.published%') then return; end if;
  for r in select c.conname from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
            where c.conrelid = 'mesa.zernio_eventos'::regclass and c.contype = 'c' and a.attname = 'evento' and cardinality(c.conkey) = 1 loop
    execute format('alter table mesa.zernio_eventos drop constraint %I', r.conname);
  end loop;
  alter table mesa.zernio_eventos add constraint zernio_eventos_evento_check check (evento in ('post.failed', 'post.partial', 'post.published'));
end $$;
create index if not exists zernio_eventos_recibido on mesa.zernio_eventos (recibido);
create index if not exists zernio_eventos_programada on mesa.zernio_eventos (programada);
create table if not exists mesa.avisos_cursor (
  id                 boolean primary key default true check (id),
  aprobaciones       timestamptz not null default now(),   -- la hora del último leído de cada tabla del portal (aplicar la
  comentarios        timestamptz not null default now(),   -- primera vez no avisa de nada de antes)
  comentarios_sesion timestamptz not null default now(),
  tic_hasta          timestamptz                           -- una pasada en marcha (50 s como mucho): dos a la vez no mandan doble
);
insert into mesa.avisos_cursor (id) values (true) on conflict (id) do nothing;
create table if not exists mesa.avisos_config (
  id            boolean primary key default true check (id),
  vapid_publica text check (vapid_publica is null or vapid_publica ~ '^B[A-Za-z0-9_-]{86}$'),   -- 65 bytes, base64url
  puesta        timestamptz,
  ext_cron      boolean not null default false,   -- pg_cron y pg_net los encendió `avisos-tarea` (al quitarla, los apaga si
  ext_net       boolean not null default false    -- nada más los usa)
);
insert into mesa.avisos_config (id) values (true) on conflict (id) do nothing;
revoke all on mesa.avisos_aparatos, mesa.avisos_lista, mesa.avisos_enviados, mesa.zernio_eventos, mesa.avisos_cursor, mesa.avisos_config
  from public, anon, authenticated, service_role;
revoke all on sequence mesa.zernio_eventos_n_seq from public, anon, authenticated, service_role;
alter table mesa.avisos_aparatos enable row level security;
alter table mesa.avisos_lista    enable row level security;
alter table mesa.avisos_enviados enable row level security;
alter table mesa.zernio_eventos  enable row level security;
alter table mesa.avisos_cursor   enable row level security;
alter table mesa.avisos_config   enable row level security;

-- Una hora ISO 8601 con Z o diferencia horaria, o null: nunca un error a media función.
create or replace function mesa.hora_ok(t text) returns timestamptz
  language plpgsql stable set search_path = '' as $$
begin
  if t is null or t !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]{1,9})?)?(Z|[+-][0-9]{2}(:?[0-9]{2})?)$' then
    return null;
  end if;
  return t::timestamptz;
exception when others then return null;
end $$;

-- Una zona horaria que Postgres conoce («Europe/Madrid»).
create or replace function mesa.zona_ok(z text) returns boolean
  language plpgsql stable set search_path = '' as $$
begin
  if z is null or z !~ '^[A-Za-z]+(/[A-Za-z0-9_+-]+){0,2}$' then return false; end if;
  perform now() at time zone z;
  return true;
exception when others then return false;
end $$;

-- El día (AAAA-MM-DD) de una hora en una zona; un día suelto (una publicación sin hora), tal cual. Solo para valores ya
-- comprobados (la lista entra comprobada por mesa_avisos_poner): no atrapa errores, para no gastar una subtransacción por fila.
create or replace function mesa.dia_de(t text, z text) returns text
  language sql stable set search_path = '' as $$
  select case when t is null then null when t ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then t
              else to_char(t::timestamptz at time zone z, 'YYYY-MM-DD') end;
$$;

-- Un `endpoint` al que se puede mandar: el servicio de avisos de Apple y, solo en el proyecto de pruebas (con
-- `mesa.avisos_pruebas`, que este archivo nunca crea), el servicio simulado de ese mismo proyecto.
create or replace function mesa.avisos_endpoint_ok(e text) returns boolean
  language plpgsql stable set search_path = '' as $$
declare
  v_pre text;
begin
  if e is null or char_length(e) > 2048 then return false; end if;
  if e ~ '^https://([a-z0-9-]+\.)+push\.apple\.com/[A-Za-z0-9._~%+=/-]+$' then return true; end if;   -- its length, above (Postgres: a {m,n} up to 255)
  if to_regclass('mesa.avisos_pruebas') is null then return false; end if;
  execute 'select p.prefijo from mesa.avisos_pruebas p where p.id' into v_pre;
  return v_pre is not null and v_pre ~ '^https://[a-z0-9]{10,40}\.supabase\.co/functions/v1/push-falso/$'
     and left(e, char_length(v_pre)) = v_pre and substr(e, char_length(v_pre) + 1) ~ '^[A-Za-z0-9_-]{1,40}/[A-Za-z0-9_-]{1,100}$';
end $$;

-- Lo que falla de una lista (§2 del contrato), o null si vale. Los topes (2000 avisos, 2 MB) los mira antes mesa_avisos_poner.
create or replace function mesa.avisos_lista_mal(l jsonb) returns text
  language plpgsql stable set search_path = '' as $$
declare
  a jsonb;
  i integer := 0;
begin
  if jsonb_typeof(l) is distinct from 'object' then return 'lista: un objeto {v, huella, hecha, tz, auto, avisos, pubs}'; end if;
  if (l -> 'v') is distinct from '1'::jsonb then return 'lista.v: 1'; end if;
  if coalesce(l ->> 'huella', '') !~ '^[0-9a-f]{64}$' then return 'lista.huella: 64 cifras hexadecimales'; end if;
  if coalesce(jsonb_typeof(l -> 'hecha'), 'null') <> 'null' and mesa.hora_ok(l ->> 'hecha') is null then return 'lista.hecha: una hora ISO'; end if;
  if coalesce(jsonb_typeof(l -> 'tz'), 'null') <> 'null' and not mesa.zona_ok(l ->> 'tz') then return 'lista.tz: una zona horaria (Europe/Madrid)'; end if;
  if jsonb_typeof(l -> 'auto') is distinct from 'object' then return 'lista.auto: {fallo, cliente, reel, resumen, laliga, caduca}'; end if;
  if exists (select 1 from jsonb_each(l -> 'auto') e where e.key !~ '^[a-z]{1,20}$' or jsonb_typeof(e.value) <> 'boolean') then
    return 'lista.auto: cada uno, sí o no';
  end if;
  if jsonb_typeof(l -> 'avisos') is distinct from 'array' then return 'lista.avisos: una lista'; end if;
  for a in select e from jsonb_array_elements(l -> 'avisos') e loop
    i := i + 1;
    if jsonb_typeof(a) is distinct from 'object' then return format('lista.avisos[%s]: un objeto', i); end if;
    if jsonb_typeof(a -> 'k') is distinct from 'string' or coalesce(char_length(a ->> 'k'), 0) not between 1 and 300
       or mesa.hora_ok(a ->> 't') is null
       or coalesce(a ->> 'tipo', '') !~ '^[a-z]{2,12}$'
       or jsonb_typeof(a -> 'titulo') is distinct from 'string' or coalesce(char_length(btrim(a ->> 'titulo')), 0) not between 1 and 200
       or coalesce(jsonb_typeof(a -> 'cuerpo'), 'null') not in ('string', 'null') or char_length(coalesce(a ->> 'cuerpo', '')) > 500
       or coalesce(jsonb_typeof(a -> 'abrir'), 'null') not in ('string', 'null')
       or coalesce(a ->> 'abrir', 'hoy') !~ '^[A-Za-z0-9][A-Za-z0-9/_.~:|%-]*$' or char_length(coalesce(a ->> 'abrir', '')) > 300 then
      return format('lista.avisos[%s] mal formado: {k (1–300), t (ISO), tipo, titulo (1–200), cuerpo (hasta 500), abrir (la ruta del iPhone)}', i);
    end if;
  end loop;
  if (select count(distinct e ->> 'k') from jsonb_array_elements(l -> 'avisos') e) <> jsonb_array_length(l -> 'avisos') then
    return 'lista.avisos: una clave k repetida';
  end if;
  if jsonb_typeof(coalesce(l -> 'pubs', '[]'::jsonb)) is distinct from 'array' then return 'lista.pubs: una lista'; end if;
  if jsonb_array_length(coalesce(l -> 'pubs', '[]'::jsonb)) > 5000 then return 'lista.pubs: como mucho 5000'; end if;
  i := 0;
  for a in select e from jsonb_array_elements(coalesce(l -> 'pubs', '[]'::jsonb)) e loop
    i := i + 1;
    if jsonb_typeof(a) is distinct from 'object' then return format('lista.pubs[%s]: un objeto', i); end if;
    if jsonb_typeof(a -> 'tablero') is distinct from 'string' or coalesce(a ->> 'tablero', '') !~ '^[^|]{1,80}$'
       or jsonb_typeof(a -> 'id') is distinct from 'string' or coalesce(a ->> 'id', '') !~ '^[^|]{1,120}$'
       or coalesce(a ->> 'pid', '') !~ '^[0-9a-f]{16}$'
       or (coalesce(jsonb_typeof(a -> 't'), 'null') <> 'null' and mesa.hora_ok(a ->> 't') is null
           and coalesce(a ->> 't', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
       or char_length(coalesce(a ->> 'cliente', '')) > 80 or char_length(coalesce(a ->> 'nombre', '')) > 120
       or char_length(coalesce(a ->> 'tipo', '')) > 30 or char_length(coalesce(a ->> 'estado', '')) > 30
       or (coalesce(jsonb_typeof(a -> 'firma'), 'null') <> 'null' and coalesce(a ->> 'firma', '') !~ '^[0-9a-f]{12}$') then
      return format('lista.pubs[%s] mal formada: {tablero, id, pid (16 hex), t (ISO, AAAA-MM-DD o null), cliente, nombre, tipo, estado, firma (12 hex o null)}', i);
    end if;
  end loop;
  return null;
end $$;

-- Lo que la lista sabe de un evento de Zernio, para nombrarlo. Con `m` («<tablero>|<slot>», ya casado): su tablero, su slot y,
-- de `pubs`, su cliente, su nombre y su tipo. Sin él: el cliente de `metadata.mesaClient` (el nombre de cualquier publicación de
-- un tablero «<cliente>-…») y, si es una historia (`mesaStory`), «Historia».
drop function if exists mesa.avisos_pub(jsonb, text);
create or replace function mesa.avisos_nombre(l jsonb, m text, meta jsonb) returns jsonb
  language sql stable set search_path = '' as $$
  with x as (select split_part(m, '|', 1) as tablero, split_part(m, '|', 2) as slot,
                    case when coalesce(meta ->> 'mesaClient', '') ~ '^[a-z0-9][a-z0-9-]{0,39}$' then meta ->> 'mesaClient' end as cli),
       p as (select q from x, jsonb_array_elements(coalesce(l -> 'pubs', '[]'::jsonb)) q
              where m is not null and q ->> 'tablero' = x.tablero and q ->> 'id' = x.slot limit 1)
  select jsonb_strip_nulls(jsonb_build_object(
    'tablero', case when m is not null then x.tablero end, 'slot', case when m is not null then x.slot end,
    'cliente', coalesce((select p.q ->> 'cliente' from p),
                        (select q ->> 'cliente' from jsonb_array_elements(coalesce(l -> 'pubs', '[]'::jsonb)) q
                          where coalesce(q ->> 'cliente', '') <> ''
                            and ((m is not null and q ->> 'tablero' = x.tablero) or (x.cli is not null and starts_with(q ->> 'tablero', x.cli || '-')))
                          limit 1)),
    'nombre', case when m is not null then (select p.q ->> 'nombre' from p) when meta ? 'mesaStory' then 'Historia' end,
    'tipo', (select p.q ->> 'tipo' from p)))
    from x;
$$;

-- Los aparatos a los que se manda: activos y de un dispositivo que Kevin no dijo «No lo reconozco» (D-298).
create or replace function mesa.avisos_destinos() returns jsonb
  language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth,
           'probar', a.probar is not null and a.probar > now() - interval '15 minutes') order by a.creado), '[]'::jsonb)
    from mesa.avisos_aparatos a left join mesa.dispositivos d on d.dispositivo = a.dispositivo
   where a.activo and d.rechazado is null
     -- y con la sesión con que se dio de alta aún abierta (D-298): «No lo reconozco», el rescate o una contraseña nueva lo apagan solos
     and exists (select 1 from auth.sessions s where s.id = a.sesion and (s.not_after is null or s.not_after > now()));
$$;

revoke all on function mesa.hora_ok(text), mesa.zona_ok(text), mesa.dia_de(text, text), mesa.avisos_endpoint_ok(text),
  mesa.avisos_lista_mal(jsonb), mesa.avisos_nombre(jsonb, text, jsonb), mesa.avisos_destinos() from public, anon, authenticated, service_role;

-- Un aparato: darlo de alta con su suscripción (`endpoint`, `p256dh` y `auth`, en base64url, con o sin `=`) o
-- quitarlo (`quitar`). Darlo de alta otra vez lo pone al día y lo vuelve a encender. Como mucho 20 activos. Uno nuevo deja una
-- fila `avisos_aparato` en la actividad (sin el endpoint ni las claves).
create or replace function public.mesa_avisos_aparato(dispositivo text, app text, endpoint text, p256dh text default null,
                                                      auth text default null, quitar boolean default false) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_avisos_aparato.dispositivo;
  v_app text := mesa_avisos_aparato.app;
  v_e text := mesa_avisos_aparato.endpoint;
  v_k text := rtrim(mesa_avisos_aparato.p256dh, '=');
  v_a text := rtrim(mesa_avisos_aparato.auth, '=');
  v_fn constant text := 'mesa_avisos_aparato';
  v_err jsonb;
  v_n integer;
  v_nuevo boolean;
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, v_app);
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err); end if;
  if not mesa.avisos_endpoint_ok(v_e) then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400, 'endpoint: la dirección https del servicio de avisos de Apple (*.push.apple.com)'));
  end if;
  if coalesce(mesa_avisos_aparato.quitar, false) then
    delete from mesa.avisos_aparatos x where x.endpoint = v_e;
    return jsonb_build_object('ok', true, 'quitado', found, 'hora', now());
  end if;
  if v_k is null or v_k !~ '^B[A-Za-z0-9_-]{86}$' or v_a is null or v_a !~ '^[A-Za-z0-9_-]{22}$' then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400, 'p256dh (el punto P-256 de 65 bytes) y auth (16 bytes), en base64url'));
  end if;
  select count(*) into v_n from mesa.avisos_aparatos x where x.activo and x.endpoint <> v_e;
  if v_n >= 20 then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, 'como mucho 20 aparatos con avisos: quita alguno', jsonb_build_object('tope', 'aparatos', 'maximo', 20)));
  end if;
  v_nuevo := not exists (select 1 from mesa.avisos_aparatos x where x.endpoint = v_e);
  insert into mesa.avisos_aparatos (endpoint, dispositivo, p256dh, auth, sesion)
  values (v_e, v_yo, v_k, v_a, ((select auth.jwt()) ->> 'session_id')::uuid)
  on conflict on constraint avisos_aparatos_pkey do update
    set dispositivo = excluded.dispositivo, p256dh = excluded.p256dh, auth = excluded.auth, sesion = excluded.sesion, puesto = now(), activo = true, fallos = 0;
  if v_nuevo then perform mesa.apuntar('avisos_aparato', v_yo, jsonb_build_object('app', mesa.app_ok(v_app))); end if;
  return jsonb_build_object('ok', true, 'activo', true, 'nuevo', v_nuevo,
    'aparatos', (select count(*) from mesa.avisos_aparatos x where x.activo), 'hora', now());
end $$;

-- La lista de avisos (§2): la pone entera la Mesa que tiene el turno (como mesa_escribir; una Mesa en pausa no). La misma
-- huella que la puesta: `igual`, sin escribir. Topes: 2 MB y 2000 avisos (rechazo `tope`, 413 en el cuerpo).
create or replace function public.mesa_avisos_poner(dispositivo text, turno bigint, app text, lista jsonb, huella text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_lista  constant integer := 2097152;   -- 2 MB
  c_avisos constant integer := 2000;
  v_yo text := mesa_avisos_poner.dispositivo;
  v_turno bigint := mesa_avisos_poner.turno;
  v_app text := mesa_avisos_poner.app;
  v_l jsonb := mesa_avisos_poner.lista;
  v_h text := mesa_avisos_poner.huella;
  v_fn constant text := 'mesa_avisos_poner';
  v_det jsonb;
  v_err jsonb;
  v_mal text;
  v_tam bigint;
  v_n integer;
  v_ant text;
  t mesa.turno;
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_det := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(v_app), 'turno', v_turno));
  v_err := mesa.validar(v_yo, v_app);
  if v_err is null and v_turno is null then v_err := mesa.rechazo('forma', 400, 'falta el turno'); end if;
  if v_err is null and coalesce(v_h, '') !~ '^[0-9a-f]{64}$' then v_err := mesa.rechazo('forma', 400, 'huella: 64 cifras hexadecimales'); end if;
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err, v_det); end if;
  v_tam := octet_length(coalesce(v_l::text, ''));
  if v_tam > c_lista then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, 'la lista pasa de 2 MB',
      jsonb_build_object('tope', 'lista', 'maximo', c_lista, 'tiene', v_tam)), v_det || jsonb_build_object('tope', 'lista', 'tiene', v_tam));
  end if;
  if jsonb_typeof(v_l -> 'avisos') = 'array' then
    v_n := jsonb_array_length(v_l -> 'avisos');
    if v_n > c_avisos then
      return mesa.rechazar(v_fn, v_yo, mesa.rechazo('tope', 413, format('como mucho %s avisos', c_avisos),
        jsonb_build_object('tope', 'avisos', 'maximo', c_avisos, 'tiene', v_n)), v_det || jsonb_build_object('tope', 'avisos', 'tiene', v_n));
    end if;
  end if;
  v_mal := mesa.avisos_lista_mal(v_l);
  if v_mal is null and (v_l ->> 'huella') <> v_h then v_mal := 'lista.huella no es la huella que se manda'; end if;
  if v_mal is not null then return mesa.rechazar(v_fn, v_yo, mesa.rechazo('forma', 400, v_mal), v_det); end if;
  -- El turno, como mesa_escribir (y en el mismo orden de bloqueo: primero el turno).
  select * into t from mesa.turno x where x.id for update;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar(v_fn, v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  select x.huella into v_ant from mesa.avisos_lista x where x.id for update;
  if v_ant = v_h then
    return jsonb_build_object('ok', true, 'igual', true, 'huella', v_h, 'hora', now(), 'epoca', mesa.epoca());
  end if;
  insert into mesa.avisos_lista (id, valor, huella, puesta, dispositivo) values (true, v_l, v_h, now(), v_yo)
  on conflict (id) do update set valor = excluded.valor, huella = excluded.huella, puesta = excluded.puesta, dispositivo = excluded.dispositivo;
  return jsonb_build_object('ok', true, 'igual', false, 'huella', v_h, 'avisos', jsonb_array_length(v_l -> 'avisos'),
    'pubs', jsonb_array_length(coalesce(v_l -> 'pubs', '[]'::jsonb)), 'hora', now(), 'epoca', mesa.epoca());
end $$;

-- La clave pública VAPID (base64url) con que la Mesa suscribe el aparato (`applicationServerKey`). Sin ella, `sin_clave`.
create or replace function public.mesa_avisos_clave(dispositivo text, app text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_avisos_clave.dispositivo;
  v_err jsonb;
  v_k text;
begin
  v_err := mesa.puerta('mesa_avisos_clave', v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_avisos_clave.app);
  if v_err is not null then return mesa.rechazar('mesa_avisos_clave', v_yo, v_err); end if;
  select x.vapid_publica into v_k from mesa.avisos_config x where x.id;
  if v_k is null then
    return mesa.rechazar('mesa_avisos_clave', v_yo, mesa.rechazo('sin_clave', 404, 'el servidor aún no tiene la clave de los avisos'));
  end if;
  return jsonb_build_object('ok', true, 'clave', v_k);
end $$;

-- «Probar aviso» (§5): uno solo a ese aparato, que tiene que ser de este dispositivo y estar activo. Queda en cola y, si la
-- tarea de cada minuto está puesta (pg_cron, pg_net y sus dos secretos en Vault), despierta ya a la función; si no, sale en la
-- pasada siguiente. Como mucho uno cada 10 s por aparato. Nunca se espera a la función ni falla por ella.
create or replace function public.mesa_avisos_probar(dispositivo text, app text, endpoint text) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_avisos_probar.dispositivo;
  v_e text := mesa_avisos_probar.endpoint;
  v_fn constant text := 'mesa_avisos_probar';
  v_err jsonb;
  r mesa.avisos_aparatos;
  v_hay boolean := false;
  v_desp boolean := false;
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_avisos_probar.app);
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err); end if;
  select * into r from mesa.avisos_aparatos x where x.endpoint = v_e for update;
  if not found or r.dispositivo <> v_yo then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('aparato', 404, 'ese aparato no tiene los avisos puestos desde esta Mesa'));
  end if;
  if not r.activo or exists (select 1 from mesa.dispositivos d where d.dispositivo = r.dispositivo and d.rechazado is not null) then
    return mesa.rechazar(v_fn, v_yo, mesa.rechazo('aparato', 409, 'ese aparato ya no recibe avisos: ponlos otra vez'));
  end if;
  if r.probar is not null and r.probar > now() - interval '10 seconds' then
    return jsonb_build_object('ok', true, 'igual', true, 'hora', now());
  end if;
  update mesa.avisos_aparatos x set probar = now() where x.endpoint = v_e;
  begin
    if to_regclass('cron.job') is not null and to_regclass('vault.decrypted_secrets') is not null
       and exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace
                    where s.nspname = 'net' and p.proname = 'http_post') then
      execute $q$select exists (select 1 from cron.job j where j.jobname = 'mesa-avisos' and j.active)
                    and exists (select 1 from vault.decrypted_secrets v where v.name = 'mesa_avisos_url')
                    and exists (select 1 from vault.decrypted_secrets v where v.name = 'mesa_avisos_tic')$q$ into v_hay;
      if v_hay then
        execute $q$select net.http_post(
            url := (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_avisos_url'),
            body := '{}'::jsonb,
            headers := jsonb_build_object('Content-Type', 'application/json',
                         'x-avisos-tic', (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_avisos_tic')),
            timeout_milliseconds := 25000)$q$;
        v_desp := true;
      end if;
    end if;
  exception when others then v_desp := false;
  end;
  return jsonb_build_object('ok', true, 'igual', false, 'despertada', v_desp, 'hora', now());
end $$;

-- Lo que dijo Zernio (§4), por orden de llegada desde un número (sin incluirlo): como mucho `limite` (de 1 a 500; 200 si no se
-- dice). `mas` dice si hay más (se sigue con `desde = hasta`). 60 días.
create or replace function public.mesa_zernio_eventos(dispositivo text, app text, desde bigint default 0, limite integer default 200)
  returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_yo text := mesa_zernio_eventos.dispositivo;
  v_desde bigint := mesa_zernio_eventos.desde;
  v_lim integer := least(greatest(coalesce(mesa_zernio_eventos.limite, 200), 1), 500);
  v_err jsonb;
  v_ev jsonb;
  v_hasta bigint;
begin
  v_err := mesa.puerta('mesa_zernio_eventos', v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, mesa_zernio_eventos.app);
  if v_err is null and (v_desde is null or v_desde < 0) then v_err := mesa.rechazo('forma', 400, 'desde: un número desde 0'); end if;
  if v_err is not null then return mesa.rechazar('mesa_zernio_eventos', v_yo, v_err); end if;
  select coalesce(jsonb_agg(jsonb_build_object('n', z.n, 'id', z.id, 'evento', z.evento, 'post', z.post, 'mesa', z.mesa,
           'programada', z.programada, 'categoria', z.categoria, 'error', z.error, 'hora', z.hora) order by z.n), '[]'::jsonb), max(z.n)
    into v_ev, v_hasta
    from (select * from mesa.zernio_eventos x where x.n > v_desde order by x.n limit v_lim) z;
  v_hasta := coalesce(v_hasta, v_desde);
  return jsonb_build_object('ok', true, 'eventos', v_ev, 'hasta', v_hasta,
    'mas', exists (select 1 from mesa.zernio_eventos x where x.n > v_hasta), 'hora', now());
end $$;

-- La pasada (solo la función, `service_role`). Una a la vez (50 s como mucho; la suelta mesa_avisos_hecho): otra a la vez
-- recibe `ocupado`. Devuelve lo necesario para decidir: los avisos de la lista con `t` en (ahora − 15 min, ahora], las claves
-- de esos ya enviadas (y la del resumen de hoy), las publicaciones de hoy y lo que dijo Zernio de hoy (para el resumen de las
-- 21:00), los aparatos (con su «Probar aviso» en cola), lo nuevo del portal desde el cursor (con el nombre del cliente, de la
-- publicación o de la sesión, y dónde se abre) y los eventos de Zernio sin avisar (de más de 30 s: el aviso automático ya tuvo
-- su ocasión; de más de 15 min, ya no se avisan). `ahora` (null: la hora del servidor) solo se puede fijar en el proyecto de
-- pruebas; en el real, como mucho 5 min de diferencia con la del servidor. Lo del portal, con 5 s de margen.
create or replace function public.mesa_avisos_tic(ahora timestamptz default null) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_ahora timestamptz := coalesce(mesa_avisos_tic.ahora, now());
  v_hasta timestamptz := now() - interval '5 seconds';
  c mesa.avisos_cursor;
  v_l jsonb;
  v_tz text;
  v_loc timestamp;
  v_dia text;
  v_avisos jsonb; v_env jsonb; v_pubs jsonb; v_zdia jsonb; v_zer jsonb; v_zpub jsonb;
  v_apr jsonb; v_com jsonb; v_cse jsonb;
  v_c_apr timestamptz; v_c_com timestamptz; v_c_cse timestamptz;
begin
  if to_regclass('mesa.avisos_pruebas') is null and abs(extract(epoch from v_ahora - now())) > 300 then
    return mesa.rechazo('forma', 400, 'ahora: solo en el proyecto de pruebas se fija la hora de la pasada');
  end if;
  insert into mesa.avisos_cursor (id) values (true) on conflict (id) do nothing;
  update mesa.avisos_cursor x set tic_hasta = now() + interval '50 seconds'
   where x.id and (x.tic_hasta is null or x.tic_hasta < now()) returning * into c;
  if not found then return jsonb_build_object('ok', true, 'ocupado', true, 'hora', now()); end if;

  -- Podas (60 días; como mucho 500 filas de cada una por pasada), los «Probar aviso» que nadie mandó en 15 min y lo de Zernio
  -- que llega tarde (nunca un aviso más atrasado).
  delete from mesa.avisos_enviados where k in (
    select e.k from mesa.avisos_enviados e where e.enviado < now() - interval '60 days' order by e.enviado limit 500);
  delete from mesa.zernio_eventos where id in (
    select z.id from mesa.zernio_eventos z where z.recibido < now() - interval '60 days' order by z.recibido limit 500);
  update mesa.avisos_aparatos x set probar = null where x.probar < now() - interval '15 minutes';
  update mesa.zernio_eventos z set avisado = now(), omitido = true where z.avisado is null and z.recibido < now() - interval '15 minutes';

  -- La guardia de LaLiga (esquema 8): si lleva 3 h sin pasada, su aviso entra en la cola antes de leerla. En su propio bloque: un
  -- fallo de la guardia nunca para los avisos (lección 257).
  begin
    perform mesa.guardia_vigilar(v_ahora);
  exception when others then
    raise warning 'guardia_vigilar: %', sqlerrm;   -- queda en el registro de Postgres; nunca rompe la pasada
  end;

  select x.valor into v_l from mesa.avisos_lista x where x.id;
  v_tz := coalesce(v_l ->> 'tz', 'Europe/Madrid');
  v_loc := v_ahora at time zone v_tz;
  v_dia := to_char(v_loc, 'YYYY-MM-DD');

  -- Los de la lista y, con su tipo encendido en `auto` (`laliga`, `caduca`), los que puso el servidor (avisos_cola), en la misma
  -- ventana y con la misma forma; los ya enviados salen por avisos_enviados como los demás.
  select coalesce(jsonb_agg(y.a order by (y.a ->> 't')::timestamptz, y.a ->> 'k'), '[]'::jsonb) into v_avisos
    from (select a from jsonb_array_elements(coalesce(v_l -> 'avisos', '[]'::jsonb)) a
           where (a ->> 't')::timestamptz > v_ahora - interval '15 minutes' and (a ->> 't')::timestamptz <= v_ahora
          union all
          select jsonb_build_object('k', q.k, 't', q.t, 'tipo', q.tipo, 'titulo', q.titulo, 'cuerpo', coalesce(q.cuerpo, ''),
                                    'abrir', 'hoy', 'urgente', q.urgente)
            from mesa.avisos_cola q
           where (v_l -> 'auto' ->> q.tipo) = 'true' and q.t > v_ahora - interval '15 minutes' and q.t <= v_ahora) y;
  select coalesce(jsonb_agg(e.k), '[]'::jsonb) into v_env
    from mesa.avisos_enviados e
   where e.k in (select a ->> 'k' from jsonb_array_elements(v_avisos) a) or e.k = 'resumen|' || v_dia;
  select coalesce(jsonb_agg(p), '[]'::jsonb) into v_pubs
    from jsonb_array_elements(coalesce(v_l -> 'pubs', '[]'::jsonb)) p
   where mesa.dia_de(p ->> 't', v_tz) = v_dia;
  select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'evento', z.evento, 'mesa', z.mesa, 'programada', z.programada)
           || mesa.avisos_nombre(v_l, z.mesa, z.metadata) order by z.programada, z.n), '[]'::jsonb) into v_zdia
    from mesa.zernio_eventos z
   where z.programada between v_ahora - interval '2 days' and v_ahora + interval '2 days'
     and to_char(z.programada at time zone v_tz, 'YYYY-MM-DD') = v_dia
     and z.evento in ('post.failed', 'post.partial')   -- los fallos del día, para el resumen (esquema 11: nunca una publicada)
     and not exists (select 1 from mesa.zernio_eventos p where p.evento = 'post.published'
                       and ((p.post is not null and p.post = z.post) or (p.mesa is not null and p.mesa = z.mesa))
                       and (p.n > z.n or p.hora > z.hora));   -- ni uno que Zernio publicó después (un reintento: revisión funcional, M2), por
                       -- su post o su publicación de la Mesa (rehecho con «programa») y por llegada o por hora (un fallo reenviado tarde), como la Mesa
  -- Los fallos sin avisar (esquema 11: solo fallos, filtrados dentro de su `limit`; `es_historia`, para «Si una historia no se
  -- publica», D-648) y, aparte y con su propio `limit`, las publicadas sin avisar (`publicadas`, que solo lee la función nueva).
  select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'evento', z.evento, 'mesa', z.mesa, 'categoria', z.categoria,
           'programada', z.programada, 'es_historia', coalesce(z.metadata ? 'mesaStory', false)) || mesa.avisos_nombre(v_l, z.mesa, z.metadata) order by z.n), '[]'::jsonb) into v_zer
    from (select * from mesa.zernio_eventos x where x.avisado is null and x.recibido <= now() - interval '30 seconds'
             and x.evento in ('post.failed', 'post.partial')
             and not exists (select 1 from mesa.zernio_eventos p where p.evento = 'post.published'
                               and ((p.post is not null and p.post = x.post) or (p.mesa is not null and p.mesa = x.mesa))
                               and (p.n > x.n or p.hora > x.hora))   -- ni uno que Zernio publicó después (revisión de seguridad, F1; segunda ronda, 2)
           order by x.n limit 50) z;
  select coalesce(jsonb_agg(jsonb_build_object('id', z.id, 'evento', z.evento, 'mesa', z.mesa, 'programada', z.programada,
           'es_historia', coalesce(z.metadata ? 'mesaStory', false)) || mesa.avisos_nombre(v_l, z.mesa, z.metadata) order by z.n), '[]'::jsonb) into v_zpub
    from (select * from mesa.zernio_eventos x where x.avisado is null and x.recibido <= now() - interval '30 seconds'
             and x.evento = 'post.published'
           order by x.n limit 50) z;

  -- Lo nuevo del portal: sus filas solo se leen. `kevin`: lo escribió Kevin (no se avisa, pero el cursor pasa).
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'cliente_id', x.cliente_id, 'cliente', x.cliente, 'servicio', x.servicio,
           'pid', x.pid, 'decision', x.decision, 'motivo', x.motivo, 'autor', x.autor, 'kevin', x.kevin, 'hora', x.hora,
           'nombre', x.nombre, 'tablero', x.tablero, 'slot', x.slot) order by x.hora, x.id), '[]'::jsonb), max(x.hora)
    into v_apr, v_c_apr
    from (select a.id, a.cliente_id, left(cl.nombre, 80) as cliente, cl.servicio, a.pid, a.decision, left(a.motivo, 300) as motivo,
                 left(a.autor_nombre, 60) as autor, exists (select 1 from public.duenos d where d.user_id = a.autor) as kevin, a.hora,
                 left(pu.nombre, 120) as nombre, r.tablero, r.slot
            from public.aprobaciones a
            join public.clientes cl on cl.id = a.cliente_id
            left join public.publicaciones pu on pu.cliente_id = a.cliente_id and pu.pid = a.pid
            left join lateral (select q ->> 'tablero' as tablero, q ->> 'id' as slot
                                 from jsonb_array_elements(coalesce(v_l -> 'pubs', '[]'::jsonb)) q where q ->> 'pid' = a.pid limit 1) r on true
           where a.hora > c.aprobaciones and a.hora <= v_hasta
           order by a.hora, a.id limit 500) x;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'cliente_id', x.cliente_id, 'cliente', x.cliente, 'servicio', x.servicio,
           'pid', x.pid, 'texto', x.texto, 'autor', x.autor, 'kevin', x.kevin, 'hora', x.hora,
           'nombre', x.nombre, 'tablero', x.tablero, 'slot', x.slot) order by x.hora, x.id), '[]'::jsonb), max(x.hora)
    into v_com, v_c_com
    from (select m.id, m.cliente_id, left(cl.nombre, 80) as cliente, cl.servicio, m.pid, left(m.texto, 300) as texto,
                 left(m.autor_nombre, 60) as autor, m.de_kevin or exists (select 1 from public.duenos d where d.user_id = m.autor) as kevin,
                 m.hora, left(pu.nombre, 120) as nombre, r.tablero, r.slot
            from public.comentarios m
            join public.clientes cl on cl.id = m.cliente_id
            left join public.publicaciones pu on pu.cliente_id = m.cliente_id and pu.pid = m.pid
            left join lateral (select q ->> 'tablero' as tablero, q ->> 'id' as slot
                                 from jsonb_array_elements(coalesce(v_l -> 'pubs', '[]'::jsonb)) q where q ->> 'pid' = m.pid limit 1) r on true
           where m.hora > c.comentarios and m.hora <= v_hasta
           order by m.hora, m.id limit 500) x;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'cliente_id', x.cliente_id, 'cliente', x.cliente, 'servicio', x.servicio,
           'sesion', x.sesion, 'texto', x.texto, 'autor', x.autor, 'kevin', x.kevin, 'hora', x.hora, 'titulo', x.titulo)
           order by x.hora, x.id), '[]'::jsonb), max(x.hora)
    into v_cse, v_c_cse
    from (select m.id, m.cliente_id, left(cl.nombre, 80) as cliente, cl.servicio, m.sesion, left(m.texto, 300) as texto,
                 left(m.autor_nombre, 60) as autor, m.de_kevin or exists (select 1 from public.duenos d where d.user_id = m.autor) as kevin,
                 m.hora, left(se.nombre, 120) as titulo
            from public.comentarios_sesion m
            join public.clientes cl on cl.id = m.cliente_id
            left join public.sesiones se on se.cliente_id = m.cliente_id and se.id = m.sesion
           where m.hora > c.comentarios_sesion and m.hora <= v_hasta
           order by m.hora, m.id limit 500) x;

  return jsonb_build_object('ok', true, 'ahora', v_ahora, 'hora', now(), 'lista', v_l is not null,
    'auto', coalesce(v_l -> 'auto', '{}'::jsonb), 'tz', v_tz,
    'local', jsonb_build_object('dia', v_dia, 'h', extract(hour from v_loc)::integer, 'm', extract(minute from v_loc)::integer),
    'avisos', v_avisos, 'enviados', v_env, 'pubs', v_pubs, 'aparatos', mesa.avisos_destinos(),
    'portal', jsonb_build_object('aprobaciones', v_apr, 'comentarios', v_com, 'comentarios_sesion', v_cse),
    'cursor', jsonb_build_object('aprobaciones', coalesce(v_c_apr, c.aprobaciones), 'comentarios', coalesce(v_c_com, c.comentarios),
                                 'comentarios_sesion', coalesce(v_c_cse, c.comentarios_sesion)),
    'zernio', v_zer, 'zernio_dia', v_zdia, 'publicadas', v_zpub);
end $$;

-- Lo hecho en una pasada o al llegar un evento de Zernio (solo la función): las claves enviadas, los eventos de Zernio ya
-- avisados, el cursor del portal (nunca hacia atrás), cómo contestó el servicio a cada aparato (`ok`; `baja` = 404/410, lo
-- apaga; `fallo`, uno más), los «Probar aviso» ya mandados y, con `soltar`, el fin de la pasada.
create or replace function public.mesa_avisos_hecho(hecho jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  h jsonb := mesa_avisos_hecho.hecho;
  v_campo text;
begin
  if jsonb_typeof(h) is distinct from 'object' then return mesa.rechazo('forma', 400, 'hecho: un objeto'); end if;
  foreach v_campo in array array['enviados', 'zernio', 'aparatos', 'probados'] loop
    if coalesce(jsonb_typeof(h -> v_campo), 'array') <> 'array' then
      return mesa.rechazo('forma', 400, format('hecho.%s: una lista (como mucho 5000)', v_campo));
    end if;
    if jsonb_array_length(coalesce(h -> v_campo, '[]'::jsonb)) > 5000 then
      return mesa.rechazo('forma', 400, format('hecho.%s: una lista (como mucho 5000)', v_campo));
    end if;
  end loop;
  if coalesce(jsonb_typeof(h -> 'cursor'), 'object') <> 'object' then return mesa.rechazo('forma', 400, 'hecho.cursor: un objeto'); end if;
  insert into mesa.avisos_enviados (k)
    select x from jsonb_array_elements_text(coalesce(h -> 'enviados', '[]'::jsonb)) x where char_length(x) between 1 and 300
  on conflict (k) do nothing;
  update mesa.zernio_eventos z set avisado = coalesce(z.avisado, now())
   where z.id in (select jsonb_array_elements_text(coalesce(h -> 'zernio', '[]'::jsonb)));
  update mesa.avisos_cursor x set
    aprobaciones = greatest(x.aprobaciones, coalesce(mesa.hora_ok(h #>> '{cursor,aprobaciones}'), x.aprobaciones)),
    comentarios = greatest(x.comentarios, coalesce(mesa.hora_ok(h #>> '{cursor,comentarios}'), x.comentarios)),
    comentarios_sesion = greatest(x.comentarios_sesion, coalesce(mesa.hora_ok(h #>> '{cursor,comentarios_sesion}'), x.comentarios_sesion))
   where x.id;
  update mesa.avisos_aparatos a set ultimo_ok = now(), fallos = 0
   where a.endpoint in (select e ->> 'endpoint' from jsonb_array_elements(coalesce(h -> 'aparatos', '[]'::jsonb)) e where e ->> 'estado' = 'ok');
  update mesa.avisos_aparatos a set activo = false
   where a.endpoint in (select e ->> 'endpoint' from jsonb_array_elements(coalesce(h -> 'aparatos', '[]'::jsonb)) e where e ->> 'estado' = 'baja');
  update mesa.avisos_aparatos a set fallos = least(a.fallos + 1, 1000000)
   where a.endpoint in (select e ->> 'endpoint' from jsonb_array_elements(coalesce(h -> 'aparatos', '[]'::jsonb)) e where e ->> 'estado' = 'fallo');
  update mesa.avisos_aparatos a set probar = null
   where a.endpoint in (select jsonb_array_elements_text(coalesce(h -> 'probados', '[]'::jsonb)));
  if h -> 'soltar' = 'true'::jsonb then update mesa.avisos_cursor x set tic_hasta = null where x.id; end if;
  return jsonb_build_object('ok', true, 'hora', now());
end $$;

-- Un evento de Zernio (solo la función, que ya comprobó su firma): se guarda una vez por su id (un reintento: `nuevo: false`).
-- Se casa con la Mesa (`mesa` = «<tablero>|<slot>») por lo que pone la skill al programar: con `metadata.mesaSlot`, la de `pubs`
-- con ese id en un tablero de `metadata.mesaClient` («<cliente>-…»; si hay varias, la de hora más cercana a la programada); una
-- historia (`mesaStory`) no se casa (`mesa` null: se avisa con «Historia» y su cliente). Sin metadata (o sin casar), por la hora
-- (`programada` igual a la `t` de una de `pubs`, ±60 s) y la `firma` del caption (sin caption, no). Con `auto.fallo` apagado
-- (o sin lista) queda como avisado sin avisar (`omitido`): encenderlo después no trae los de antes. Devuelve con quién se casó,
-- cómo se llama y, si hay que avisar, los aparatos. Esquema 11 (D-648): también `post.published`. Un fallo de una historia avisa
-- con `hfallo` (una lista de antes, sin él: con `fallo`, como siempre); una publicada, con `ppub` (o `hpub`, una historia), solo
-- si se casó (una historia, con su cliente) y si Zernio dice que fue hace menos de 15 min (sus reintentos llegan hasta ~51 h):
-- nunca un «Publicado» atrasado. La avisa la pasada, no la ruta de Zernio (así se agrupa con lo demás, D-476).
create or replace function public.mesa_zernio_guardar(evento jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  e jsonb := mesa_zernio_guardar.evento;
  v_id text;
  v_ev text;
  v_prog timestamptz;
  v_firma text;
  v_meta jsonb;
  v_mesa text;
  v_slot text;
  v_cli text;
  v_l jsonb;
  v_avisar boolean;
  v_hist boolean;
  v_hora timestamptz;
begin
  if jsonb_typeof(e) is distinct from 'object' then return mesa.rechazo('forma', 400, 'evento: un objeto'); end if;
  v_id := e ->> 'id';
  v_ev := e ->> 'evento';
  if coalesce(v_id, '') !~ '^[A-Za-z0-9_.:-]{1,100}$' then return mesa.rechazo('forma', 400, 'evento.id: de 1 a 100 letras, cifras, _ . : o -'); end if;
  if coalesce(v_ev, '') not in ('post.failed', 'post.partial', 'post.published') then return mesa.rechazo('forma', 400, 'evento.evento: post.failed, post.partial o post.published'); end if;
  if jsonb_typeof(e -> 'metadata') = 'object' and octet_length((e -> 'metadata')::text) <= 2048 then v_meta := e -> 'metadata'; end if;
  v_prog := mesa.hora_ok(e ->> 'programada');
  if coalesce(e ->> 'firma', '') ~ '^[0-9a-f]{12}$' then v_firma := e ->> 'firma'; end if;
  delete from mesa.zernio_eventos where id in (
    select z.id from mesa.zernio_eventos z where z.recibido < now() - interval '60 days' order by z.recibido limit 200);
  insert into mesa.zernio_eventos (id, evento, post, metadata, programada, error, categoria, hora, firma)
  values (v_id, v_ev, case when coalesce(e ->> 'post', '') ~ '^[A-Za-z0-9_-]{1,64}$' then e ->> 'post' end, v_meta, v_prog,
          left(e ->> 'error', 500), case when coalesce(e ->> 'categoria', '') ~ '^[a-z_]{1,60}$' then e ->> 'categoria' end,
          least(coalesce(mesa.hora_ok(e ->> 'hora'), now()), now()), v_firma)   -- nunca una hora futura (revisión de seguridad, B1)
  on conflict (id) do nothing
  returning hora into v_hora;
  if not found then return jsonb_build_object('ok', true, 'nuevo', false, 'id', v_id); end if;

  select x.valor into v_l from mesa.avisos_lista x where x.id;
  v_slot := v_meta ->> 'mesaSlot';
  if coalesce(v_meta ->> 'mesaClient', '') ~ '^[a-z0-9][a-z0-9-]{0,39}$' then v_cli := v_meta ->> 'mesaClient'; end if;
  if char_length(coalesce(v_slot, '')) between 1 and 120 then
    select (p ->> 'tablero') || '|' || (p ->> 'id') into v_mesa
      from jsonb_array_elements(coalesce(v_l -> 'pubs', '[]'::jsonb)) p
     where p ->> 'id' = v_slot and (case when v_cli is not null then starts_with(p ->> 'tablero', v_cli || '-')
                                          else v_ev <> 'post.published' end)   -- una publicada, solo con su cliente (revisión de seguridad, B3)
     order by case when v_prog is not null and coalesce(p ->> 't', '') ~ 'T'
                   then abs(extract(epoch from (p ->> 't')::timestamptz - v_prog)) end nulls last, p ->> 'tablero' desc
     limit 1;
  end if;
  if v_mesa is null and not coalesce(v_meta ? 'mesaStory', false) and v_firma is not null and v_prog is not null then
    select (p ->> 'tablero') || '|' || (p ->> 'id') into v_mesa
      from jsonb_array_elements(coalesce(v_l -> 'pubs', '[]'::jsonb)) p
     where p ->> 'firma' = v_firma and coalesce(p ->> 't', '') ~ 'T'
       and abs(extract(epoch from (p ->> 't')::timestamptz - v_prog)) <= 60
     order by abs(extract(epoch from (p ->> 't')::timestamptz - v_prog)), p ->> 'tablero', p ->> 'id'
     limit 1;
  end if;
  v_hist := coalesce(v_meta ? 'mesaStory', false);
  if v_ev = 'post.published' then
    v_avisar := coalesce(v_l -> 'auto' -> (case when v_hist then 'hpub' else 'ppub' end) = 'true'::jsonb, false)
                and (v_mesa is not null or (v_hist and v_cli is not null))
                and mesa.hora_ok(e ->> 'hora') is not null and v_hora > now() - interval '15 minutes';   -- sin su hora, no (B1)
  elsif v_hist and v_l -> 'auto' ? 'hfallo' then
    v_avisar := coalesce(v_l -> 'auto' -> 'hfallo' = 'true'::jsonb, false);
  else
    v_avisar := coalesce(v_l -> 'auto' -> 'fallo' = 'true'::jsonb, false);
  end if;
  -- un fallo que llega cuando Zernio ya dijo publicado algo posterior de la misma publicación (un envío repetido tarde): sin avisar,
  -- como la pasada y el resumen; uno de después de la publicada, sí (segunda ronda, 2)
  if v_avisar and v_ev <> 'post.published' and exists (select 1 from mesa.zernio_eventos p where p.evento = 'post.published' and p.id <> v_id
       and ((p.post is not null and p.post = e ->> 'post') or (p.mesa is not null and p.mesa = v_mesa)) and p.hora > v_hora) then
    v_avisar := false;
  end if;
  update mesa.zernio_eventos z
     set mesa = v_mesa, avisado = case when v_avisar then null else now() end, omitido = not v_avisar
   where z.id = v_id;
  return jsonb_build_object('ok', true, 'nuevo', true, 'avisar', v_avisar, 'id', v_id, 'evento', v_ev, 'mesa', v_mesa, 'es_historia', v_hist,
           'categoria', case when coalesce(e ->> 'categoria', '') ~ '^[a-z_]{1,60}$' then e ->> 'categoria' end)
    || mesa.avisos_nombre(v_l, v_mesa, v_meta)
    || jsonb_build_object('aparatos', case when v_avisar and v_ev <> 'post.published' then mesa.avisos_destinos() else '[]'::jsonb end);   -- una publicada la avisa la pasada (B5)
end $$;

-- Las de Kevin, solo con su sesión; las de la función, solo con la clave secreta (`service_role`). Nada para anon.
revoke all on function public.mesa_avisos_aparato(text, text, text, text, text, boolean), public.mesa_avisos_poner(text, bigint, text, jsonb, text),
  public.mesa_avisos_clave(text, text), public.mesa_avisos_probar(text, text, text), public.mesa_zernio_eventos(text, text, bigint, integer),
  public.mesa_avisos_tic(timestamptz), public.mesa_avisos_hecho(jsonb), public.mesa_zernio_guardar(jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.mesa_avisos_aparato(text, text, text, text, text, boolean), public.mesa_avisos_poner(text, bigint, text, jsonb, text),
  public.mesa_avisos_clave(text, text), public.mesa_avisos_probar(text, text, text), public.mesa_zernio_eventos(text, text, bigint, integer)
  to authenticated;
grant execute on function public.mesa_avisos_tic(timestamptz), public.mesa_avisos_hecho(jsonb), public.mesa_zernio_guardar(jsonb) to service_role;

-- ───────────────────────── La guardia de LaLiga y las caducidades (esquema 8, lote 6 de «Mesa 6.0», D-481, D-482) ─────────────────────────
-- Los fines de semana de partido, LaLiga hace que las operadoras bloqueen direcciones de Cloudflare: el portal, la Mesa, la nube
-- (Supabase), el almacén de fotos de Zernio (R2) o zernio.com pueden dejar de abrir. La función `guardia`
-- (servidor/funciones/guardia.ts) mira cada 30 minutos (la tarea de `tools/web.mjs guardia-tarea`) qué direcciones tiene cada uno y
-- si hayahora.futbol las da por bloqueadas, y llama a `mesa_guardia_pasada` con lo que vio: el estado de cada servicio, sus
-- operadoras y desde cuándo, nunca una IP. Aquí se decide qué cambió y qué se avisa, una sola vez cada cosa. El contrato, en
-- .claude/rediseno/mesa-60/scripts/lote-6/contrato.md (fuera de git).
--   guardia_config    una fila: si la tarea está puesta (`encendida`, la pone `guardia-tarea`), la última pasada y la última buena,
--                     los fallos seguidos de la fuente, desde cuándo está ciega, el aviso de «3 h sin mirar» y el último resumen
--   guardia_bloqueos  cada bloqueo de un servicio (como mucho uno abierto por servicio), con sus operadoras (las de todo el bloqueo)
--   guardia_pasadas   cada pasada (30 días): la fuente y el estado de cada servicio, sin IP
--   guardia_hechos    la clave `k` de cada cosa ya avisada (400 días): nada sale dos veces
--   guardia_correos   los correos para Kevin hasta que salen (5 intentos y 24 h como mucho; 60 días). Los manda la función
--   caducidades       lo que caduca (dominios, certificados, tokens…) y la copia del mes (`cada: mes`); la pone `tools/web.mjs
--                     caducidades` desde un archivo fuera de git (el repo es público: aquí nunca un nombre ni una fecha reales)
--   avisos_cola       lo que el servidor pone para el iPhone: lo manda la pasada de los avisos (`mesa_avisos_tic`) solo con
--                     `auto.laliga` o `auto.caduca` encendido en la lista de la Mesa
-- Al momento (iPhone y correo), solo el portal, la Mesa y la nube; el almacén de Zernio y zernio.com, solo en «Avisos» (la
-- actividad) y en el resumen de los lunes. Las horas de las reglas (las 09:00, el lunes, el día) y de los textos, en hora de Madrid:
-- la pasada llega en UTC. Solo `service_role` (la función, con la clave secreta) llama a `mesa_guardia_*`; Kevin lo ve en su
-- actividad (`mesa_actividad`). `ahora` solo se fija en el proyecto de pruebas, con `mesa.guardia_pruebas` (la crea
-- servidor/guardia-pruebas.sql, nunca este archivo; `tools/web.mjs guardia real` no sigue si el real la tiene).

-- Las operadoras de un bloqueo (para su CHECK): como mucho 10, cada una de 1 a 40 letras.
create or replace function mesa.guardia_operadores_ok(a text[]) returns boolean
  language sql immutable set search_path = '' as $$
  select a is not null and coalesce(cardinality(a), 0) <= 10
     and not exists (select 1 from unnest(a) x where x is null or char_length(x) not between 1 and 40);
$$;

create table if not exists mesa.guardia_config (
  id              boolean primary key default true check (id),
  encendida       boolean not null default false,       -- la tarea de cada 30 min está puesta (guardia-tarea si / no)
  encendida_desde timestamptz,
  ultima          timestamptz,                          -- la `ahora` de la última pasada
  ultima_ok       timestamptz,                          -- la de la última con la fuente leída
  fallos          integer not null default 0 check (fallos >= 0),   -- pasadas seguidas sin poder leer la fuente
  primer_fallo    timestamptz,                          -- la primera de esas
  ciega_desde     timestamptz,                          -- avisado «No puedo mirar» (con 3 fallos seguidos)
  parada_avisada  timestamptz,                          -- avisado «lleva 3 h sin mirar» (mesa.guardia_vigilar)
  semanal         timestamptz,                          -- el último resumen de los lunes
  check ((fallos = 0) = (primer_fallo is null)),
  check (not encendida or encendida_desde is not null)
);
insert into mesa.guardia_config (id) values (true) on conflict (id) do nothing;
create table if not exists mesa.guardia_bloqueos (
  id         bigint generated always as identity primary key,
  servicio   text not null check (servicio in ('portal', 'mesa', 'nube', 'r2', 'zernio')),
  operadores text[] not null default '{}' check (mesa.guardia_operadores_ok(operadores)),
  desde      timestamptz not null,                      -- el inicio que da la fuente (nunca futuro)
  visto      timestamptz not null,                      -- la última pasada que lo vio bloqueado
  hasta      timestamptz,                               -- null: abierto
  check (hasta is null or hasta >= desde)
);
create unique index if not exists guardia_bloqueos_abierto on mesa.guardia_bloqueos (servicio) where hasta is null;
create index if not exists guardia_bloqueos_desde on mesa.guardia_bloqueos (desde);
create index if not exists guardia_bloqueos_hasta on mesa.guardia_bloqueos (hasta) where hasta is not null;
create table if not exists mesa.guardia_pasadas (
  id      bigint generated always as identity primary key,
  hora    timestamptz not null default now(),
  fuente  text not null check (fuente in ('ok', 'caida', 'forma')),
  detalle jsonb not null default '{}' check (jsonb_typeof(detalle) = 'object' and octet_length(detalle::text) <= 1024)   -- nunca una IP
);
create index if not exists guardia_pasadas_hora on mesa.guardia_pasadas (hora);
create table if not exists mesa.guardia_hechos (
  k    text primary key check (char_length(k) between 1 and 300),
  hora timestamptz not null default now()
);
create index if not exists guardia_hechos_hora on mesa.guardia_hechos (hora);
create table if not exists mesa.guardia_correos (
  k        text primary key check (char_length(k) between 1 and 300),
  asunto   text not null check (char_length(asunto) between 1 and 150 and asunto !~ '[\r\n]'),
  texto    text not null check (char_length(texto) between 1 and 4000),
  creado   timestamptz not null default now(),
  enviado  timestamptz,
  intentos integer not null default 0 check (intentos >= 0),
  error    text check (error is null or char_length(error) <= 200)   -- el paso en que falló, nunca lo que contestó el servidor
);
create index if not exists guardia_correos_creado on mesa.guardia_correos (creado);
-- Dado a una pasada para mandarlo: otra pasada a la vez (la tarea y un `guardia probar`) no lo manda también (5 min).
alter table mesa.guardia_correos add column if not exists reservado timestamptz;
create table if not exists mesa.caducidades (
  id     text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  nombre text not null check (char_length(nombre) between 1 and 80 and nombre !~ '[[:cntrl:]]'),
  fecha  date,                                          -- null: no avisa; con `cada: mes`, su día del mes
  que    text check (que is null or (char_length(que) <= 200 and que !~ '[[:cntrl:]]')),
  cada   text check (cada is null or cada = 'mes'),
  puesta timestamptz not null default now(),
  check (cada is null or fecha is not null)
);
create table if not exists mesa.avisos_cola (
  k       text primary key check (char_length(k) between 1 and 300),
  tipo    text not null check (tipo in ('laliga', 'caduca')),   -- la casilla de `auto` que lo deja salir
  t       timestamptz not null,
  titulo  text not null check (char_length(titulo) between 1 and 120),
  cuerpo  text check (cuerpo is null or char_length(cuerpo) <= 400),
  urgente boolean not null default false
);
create index if not exists avisos_cola_t on mesa.avisos_cola (t);
revoke all on mesa.guardia_config, mesa.guardia_bloqueos, mesa.guardia_pasadas, mesa.guardia_hechos, mesa.guardia_correos,
  mesa.caducidades, mesa.avisos_cola from public, anon, authenticated, service_role;
revoke all on sequence mesa.guardia_bloqueos_id_seq, mesa.guardia_pasadas_id_seq from public, anon, authenticated, service_role;
alter table mesa.guardia_config   enable row level security;
alter table mesa.guardia_bloqueos enable row level security;
alter table mesa.guardia_pasadas  enable row level security;
alter table mesa.guardia_hechos   enable row level security;
alter table mesa.guardia_correos  enable row level security;
alter table mesa.caducidades      enable row level security;
alter table mesa.avisos_cola      enable row level security;

-- Una hora para las claves `k`: en UTC y con milisegundos, la misma sea cual sea la zona de la sesión.
create or replace function mesa.guardia_iso(t timestamptz) returns text
  language sql stable set search_path = '' as $$
  select to_char(t at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;

-- Lo que se dice de cada servicio (§1 del contrato): su nombre, «del …», qué deja de funcionar y qué pasa al terminar.
create or replace function mesa.guardia_txt(s text, campo text) returns text
  language sql immutable set search_path = '' as $$
  select case campo
    when 'nombre' then case s when 'portal' then 'el portal' when 'mesa' then 'la Mesa' when 'nube' then 'la nube de la Mesa'
                              when 'r2' then 'el almacén de fotos de Zernio' when 'zernio' then 'zernio.com' end
    when 'de' then case s when 'portal' then 'del portal' when 'mesa' then 'de la Mesa' when 'nube' then 'de la nube de la Mesa'
                          when 'r2' then 'del almacén de fotos de Zernio' when 'zernio' then 'de zernio.com' end
    when 'que' then case s when 'portal' then 'tus clientes no abren su web' when 'mesa' then 'la Mesa no abre en el navegador'
                           when 'nube' then 'no van la nube de la Mesa, el iPhone ni el portal'
                           when 'r2' then 'no se pueden subir fotos a Zernio desde la Mesa'
                           when 'zernio' then 'no se puede programar desde este Mac' end
    when 'fin' then case s when 'portal' then 'Tus clientes vuelven a abrir su web.' when 'mesa' then 'La Mesa vuelve a abrir.'
                           when 'nube' then 'La nube vuelve a funcionar.' when 'r2' then 'Vuelve a funcionar.'
                           when 'zernio' then 'Vuelve a funcionar.' end
  end;
$$;

-- «A», «A y B», «A, B y C».
create or replace function mesa.guardia_lista(a text[]) returns text
  language sql immutable set search_path = '' as $$
  select case when coalesce(cardinality(a), 0) = 0 then ''
              when cardinality(a) = 1 then a[1]
              else array_to_string(a[1:cardinality(a) - 1], ', ') || ' y ' || a[cardinality(a)] end;
$$;

-- «16 feb» o, con el día de la semana, «sáb 5 dic» (los meses como la Mesa: «sept»).
create or replace function mesa.guardia_dia(d date, semana boolean default false) returns text
  language sql immutable set search_path = '' as $$
  select case when semana then (array['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'])[extract(isodow from d)::integer] || ' ' else '' end
      || extract(day from d)::integer || ' '
      || (array['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'])[extract(month from d)::integer];
$$;

-- Lo que va detrás de «desde» o «hasta», en hora de Madrid: «las 16:00» si es el día de `ahora`; si no, «el 29 nov a las 16:00».
create or replace function mesa.guardia_cuando(t timestamptz, ahora timestamptz) returns text
  language sql stable set search_path = '' as $$
  select case when (t at time zone 'Europe/Madrid')::date = (ahora at time zone 'Europe/Madrid')::date
              then 'las ' || to_char(t at time zone 'Europe/Madrid', 'HH24:MI')
              else 'el ' || mesa.guardia_dia((t at time zone 'Europe/Madrid')::date) || ' a las ' || to_char(t at time zone 'Europe/Madrid', 'HH24:MI') end;
$$;

-- «45 min», «2 h 30 min», «1 día y 3 h» (los minutos, redondeados; con días, sin minutos).
create or replace function mesa.guardia_duracion(t0 timestamptz, t1 timestamptz) returns text
  language plpgsql immutable set search_path = '' as $$
declare
  m bigint := round(greatest(extract(epoch from t1 - t0), 0) / 60);
  d bigint;
  h bigint;
begin
  if m < 1 then return 'menos de 1 min'; end if;
  if m < 60 then return m || ' min'; end if;
  if m < 1440 then return (m / 60) || ' h' || case when m % 60 > 0 then ' ' || (m % 60) || ' min' else '' end; end if;
  d := m / 1440;
  h := (m % 1440) / 60;
  return d || case when d = 1 then ' día' else ' días' end || case when h > 0 then ' y ' || h || ' h' else '' end;
end $$;

-- ───────────────────────── La copia fuera de casa (esquema 13, lote 3 de «varios aparatos», D-1012, D-1013) ─────────────────────────
-- La última copia buena de cada origen (`tools/copia-fuera.mjs`): `mac`, lo de este Mac; `base`, esta base de datos; `nube`, los
-- archivos del almacén. La apunta quien la hizo, justo después de comprobarla: el Mac, por la API de gestión; la máquina de la nube,
-- con su propio rol (`copia_nube`, de `tools/web.mjs copia-rol`), que solo lee y solo puede llamar a `mesa.copia_apuntar` y a
-- `mesa.copia_espejo` (esquema 17, junto al espejo). Un origen
-- sin fila no cuenta: empieza a contar con su primera copia. La guardia mira (paso 5): más de 3 días sin una buena, un correo al día.
create table if not exists mesa.copias (
  origen   text primary key check (origen in ('mac', 'base', 'nube')),
  buena    timestamptz not null,                        -- cuándo se hizo la última buena
  datos    jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 1024),   -- su id y cuánto lleva; nunca una ruta
  apuntada timestamptz not null default now()
);
revoke all on mesa.copias from public, anon, authenticated, service_role;
alter table mesa.copias enable row level security;

-- Una copia buena. Nunca va hacia atrás (la de antes no pisa a la de ahora) ni es del futuro (un reloj mal puesto taparía los días
-- sin copia). La máquina de la nube no puede decir que el Mac hizo la suya.
create or replace function mesa.copia_apuntar(p_origen text, p_buena timestamptz, p_datos jsonb default '{}') returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_buena timestamptz;
begin
  if p_origen is null or p_origen not in ('mac', 'base', 'nube') then return mesa.rechazo('forma', 400, 'origen: mac, base o nube'); end if;
  if session_user = 'copia_nube' and p_origen = 'mac' then return mesa.rechazo('permiso', 403, 'la copia del Mac la apunta el Mac'); end if;
  if p_buena is null or p_buena > now() + interval '5 minutes' then return mesa.rechazo('forma', 400, 'buena: la hora de la copia, nunca del futuro'); end if;
  if jsonb_typeof(p_datos) is distinct from 'object' or octet_length(p_datos::text) > 1024 then
    return mesa.rechazo('forma', 400, 'datos: un objeto de 1 KB como mucho');
  end if;
  insert into mesa.copias as c (origen, buena, datos) values (p_origen, p_buena, p_datos)
    on conflict (origen) do update set buena = excluded.buena, datos = excluded.datos, apuntada = now() where c.buena < excluded.buena;
  select c.buena into v_buena from mesa.copias c where c.origen = p_origen;
  return jsonb_build_object('ok', true, 'origen', p_origen, 'buena', v_buena);
end $$;

-- El correo de las que llevan más de 3 días sin hacerse, todas en uno: {asunto, texto}. null: ninguna.
create or replace function mesa.copia_aviso(p_ahora timestamptz) returns jsonb
  language sql stable set search_path = '' as $$
  with v as (
    select c.origen, array_position(array['mac', 'base', 'nube'], c.origen) as o,
           case c.origen when 'mac' then 'La copia de tu Mac' when 'base' then 'La copia de la base de datos' else 'La copia de las fotos de la nube' end
             || ' lleva ' || floor(extract(epoch from p_ahora - c.buena) / 86400)::integer || ' días sin hacerse' as que,
           'La última buena es ' || replace(mesa.guardia_cuando(c.buena, p_ahora), 'el ', 'del ') || '.' as ultima,
           case c.origen when 'mac' then 'Qué hacer: deja el Mac encendido o dormido esta noche, con internet. Si mañana te vuelvo a escribir, díselo a Claude.'
                         else 'Qué hacer: díselo a Claude. No depende de tu Mac: la hace una máquina que se enciende sola una vez al día.' end as hacer
      from mesa.copias c where c.buena < p_ahora - interval '3 days')
  select case when count(*) > 0 then jsonb_build_object(
           'asunto', case when count(*) = 1 then min(v.que) else count(*) || ' copias llevan días sin hacerse' end,
           'texto', string_agg(v.que || '. ' || v.ultima || E'\n' || v.hacer, E'\n\n' order by v.o)
                    || E'\n\nLo que ya estaba copiado sigue guardado. Te escribo una vez al día hasta que vuelva a hacerse.') end
    from v;
$$;
revoke all on function mesa.copia_apuntar(text, timestamptz, jsonb), mesa.copia_aviso(timestamptz) from public, anon, authenticated, service_role;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'copia_nube') then
    grant execute on function mesa.copia_apuntar(text, timestamptz, jsonb) to copia_nube;
  end if;
end $$;

-- Una cosa que avisar (§3, pasos 6 y 7): solo si su clave `k` entra nueva en guardia_hechos (si no, null: ya se avisó). Deja su
-- fila en la actividad («Avisos» de la Mesa; sin usuario ni dispositivo, nunca una IP), su aviso para el iPhone (avisos_cola, con
-- `t` = la hora de la pasada) y su correo, según el tipo:
--   empieza / termina  actividad `laliga` / `laliga_fin`; del portal, la Mesa o la nube, también el iPhone (`laliga`) y el correo
--   ciega / vuelve     actividad `guardia_ciega` / `guardia_vuelve`, el iPhone (`laliga`) y el correo
--   caduca / copia     el iPhone (`caduca`) y el correo
--   semana             solo el correo (su texto llega hecho)
--   sin_copia          solo el correo (su asunto y su texto llegan hechos, de mesa.copia_aviso)
--   correo             actividad `guardia_correo` {paso} y el iPhone (`laliga`), nunca correo: los correos no salen
-- Urgentes: empieza y ciega. En `p`: servicio, operadores (una lista), desde, hasta, fuente, nombre, fecha, que, dias, paso, asunto o texto.
create or replace function mesa.guardia_evento(p_tipo text, p_k text, p_ahora timestamptz, p jsonb) returns jsonb
  language plpgsql volatile set search_path = '' as $$
declare
  v_s text := p ->> 'servicio';
  v_ops text[];
  v_lops text;
  v_desde timestamptz := (p ->> 'desde')::timestamptz;
  v_hasta timestamptz := (p ->> 'hasta')::timestamptz;
  v_fecha date := (p ->> 'fecha')::date;
  v_dias integer := (p ->> 'dias')::integer;
  v_nombre text := p ->> 'nombre';
  v_que text := nullif(btrim(coalesce(p ->> 'que', '')), '');
  v_al_momento boolean := coalesce(p ->> 'servicio', '') in ('portal', 'mesa', 'nube');
  v_act text;
  v_det jsonb;
  v_cola text;
  v_tit text;
  v_cue text;
  v_asunto text;
  v_texto text;
  v_pie constant text := E'\n\n— La guardia de la Mesa, que mira cada 30 minutos.';
begin
  insert into mesa.guardia_hechos (k) values (p_k) on conflict (k) do nothing;
  if not found then return null; end if;
  select coalesce(array_agg(o.x order by o.i), '{}') into v_ops
    from jsonb_array_elements_text(coalesce(p -> 'operadores', '[]'::jsonb)) with ordinality o(x, i);
  v_lops := mesa.guardia_lista(v_ops);
  if p_tipo = 'empieza' then
    v_act := 'laliga';
    v_det := jsonb_build_object('servicio', v_s, 'operadores', to_jsonb(v_ops), 'desde', v_desde);
    if v_al_momento then
      v_cola := 'laliga';
      v_tit := 'Bloqueo de LaLiga: ' || mesa.guardia_txt(v_s, 'nombre');
      v_cue := upper(left(mesa.guardia_txt(v_s, 'que'), 1)) || substr(mesa.guardia_txt(v_s, 'que'), 2) || '. '
            || case when v_lops <> '' then v_lops || ', desde ' else 'Desde ' end || mesa.guardia_cuando(v_desde, p_ahora) || '.';
      v_texto := 'Desde ' || mesa.guardia_cuando(v_desde, p_ahora) || ', '
            || case when v_lops = '' then 'está bloqueada la dirección ' || mesa.guardia_txt(v_s, 'de')
                    else v_lops || case when cardinality(v_ops) = 1 then ' bloquea' else ' bloquean' end
                         || ' la dirección ' || mesa.guardia_txt(v_s, 'de') end
            || ': ' || mesa.guardia_txt(v_s, 'que') || E'.\n\nTe escribo otra vez cuando termine.';
    end if;
  elsif p_tipo = 'termina' then
    v_act := 'laliga_fin';
    v_det := jsonb_build_object('servicio', v_s, 'operadores', to_jsonb(v_ops), 'desde', v_desde, 'hasta', v_hasta);
    if v_al_momento then
      v_cola := 'laliga';
      v_tit := 'Terminó el bloqueo: ' || mesa.guardia_txt(v_s, 'nombre');
      v_cue := mesa.guardia_txt(v_s, 'fin') || ' Duró ' || mesa.guardia_duracion(v_desde, v_hasta) || '.';
      v_texto := 'Terminó el bloqueo de la dirección ' || mesa.guardia_txt(v_s, 'de')
            || case when v_lops <> '' then ' (' || v_lops || ')' else '' end || '. ' || mesa.guardia_txt(v_s, 'fin')
            || E'\n\nDuró ' || mesa.guardia_duracion(v_desde, v_hasta) || ': desde ' || mesa.guardia_cuando(v_desde, p_ahora)
            || ' hasta ' || mesa.guardia_cuando(v_hasta, p_ahora) || '.';
    end if;
  elsif p_tipo = 'ciega' then
    v_act := 'guardia_ciega';
    v_det := jsonb_build_object('desde', v_desde, 'fuente', p ->> 'fuente');
    v_cola := 'laliga';
    v_tit := 'No puedo mirar los bloqueos de LaLiga';
    v_cue := case when p ->> 'fuente' = 'forma' then 'hayahora cambió la forma de sus datos desde ' else 'hayahora no contesta desde ' end
          || mesa.guardia_cuando(v_desde, p_ahora) || '.';
    v_texto := v_tit || ': ' || v_cue
          || E'\n\nMientras, no sé si LaLiga bloquea el portal, la Mesa o la nube. Te escribo cuando vuelva a mirar.';
  elsif p_tipo = 'vuelve' then
    v_act := 'guardia_vuelve';
    v_det := jsonb_build_object('desde', v_desde);
    v_cola := 'laliga';
    v_tit := 'Vuelvo a mirar los bloqueos de LaLiga';
    v_cue := 'Estuve sin mirar desde ' || mesa.guardia_cuando(v_desde, p_ahora) || '.';
    v_texto := v_tit || '. ' || v_cue;
  elsif p_tipo = 'caduca' then
    v_cola := 'caduca';
    v_tit := case when v_dias = 1 then 'Caduca mañana: ' else 'Caduca en ' || v_dias || ' días: ' end || v_nombre;
    v_cue := 'El ' || mesa.guardia_dia(v_fecha) || '.' || coalesce(' ' || v_que, '');
    v_texto := v_nombre || ' caduca el ' || to_char(v_fecha, 'DD/MM/YYYY')
          || case when v_dias = 1 then ', mañana.' else ', dentro de ' || v_dias || ' días.' end
          || coalesce(E'\n\nQué hacer: ' || v_que, '');
  elsif p_tipo = 'copia' then
    v_cola := 'caduca';
    v_tit := 'Toca la copia del mes';
    v_cue := v_nombre || '.' || coalesce(' ' || v_que, '');
    v_texto := v_cue;
  elsif p_tipo = 'semana' then
    v_asunto := 'Bloqueos de la semana';
    v_texto := p ->> 'texto';
  elsif p_tipo = 'sin_copia' then
    v_asunto := p ->> 'asunto';
    v_texto := p ->> 'texto';
  elsif p_tipo = 'correo' then
    v_act := 'guardia_correo';
    v_det := jsonb_build_object('paso', left(coalesce(p ->> 'paso', 'sin paso'), 60));
    v_cola := 'laliga';
    v_tit := 'No puedo mandarte los correos de la guardia';
    v_cue := 'El buzón falla en «' || left(coalesce(p ->> 'paso', 'sin paso'), 60)
          || '». Si cambiaste su contraseña, vuelve a poner la guardia (guardia real --si).';
  else
    raise exception 'mesa.guardia_evento: no hay un tipo «%»', p_tipo;
  end if;
  if v_act is not null then perform mesa.portal_apuntar(v_act, null, null, v_det); end if;
  if v_cola is not null then
    insert into mesa.avisos_cola (k, tipo, t, titulo, cuerpo, urgente)
    values (p_k, v_cola, p_ahora, left(v_tit, 120), left(v_cue, 400), p_tipo in ('empieza', 'ciega'))
    on conflict (k) do nothing;
  end if;
  if v_texto is not null then
    insert into mesa.guardia_correos (k, asunto, texto)
    values (p_k, left(coalesce(v_asunto, v_tit), 150), left(v_texto, 4000 - char_length(v_pie)) || v_pie)
    on conflict (k) do nothing;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('tipo', p_tipo, 'k', p_k, 'servicio', v_s));
end $$;

-- Lo que mira la pasada de los avisos cada minuto (mesa_avisos_tic, en su propio bloque): con la guardia encendida y más de 3 h
-- sin pasada, avisa una vez (actividad `guardia_parada` y el iPhone, urgente; nunca correo: si no hay pasada, puede que la función
-- tampoco pueda escribir). La pasada buena siguiente avisa «Vuelvo a mirar». Las 3 h cuentan desde la última pasada o desde que se
-- encendió, lo más reciente (encenderla horas después de una pasada no da una alarma falsa). Si una pasada tiene la fila, se salta
-- este minuto (hay una pasada en marcha: nada que vigilar).
create or replace function mesa.guardia_vigilar(p_ahora timestamptz) returns void
  language plpgsql volatile set search_path = '' as $$
declare
  c mesa.guardia_config;
  v_ult timestamptz;
  v_k text;
begin
  select * into c from mesa.guardia_config g where g.id for update skip locked;
  if not found or not c.encendida or c.parada_avisada is not null then return; end if;
  v_ult := greatest(c.ultima, c.encendida_desde);   -- greatest no mira los nulos
  if v_ult is null or v_ult >= p_ahora - interval '3 hours' then return; end if;
  update mesa.guardia_config g set parada_avisada = p_ahora where g.id;
  v_k := 'parada|' || mesa.guardia_iso(v_ult);
  insert into mesa.guardia_hechos (k) values (v_k) on conflict (k) do nothing;
  if not found then return; end if;
  perform mesa.portal_apuntar('guardia_parada', null, null, jsonb_build_object('ultima', v_ult));
  insert into mesa.avisos_cola (k, tipo, t, titulo, cuerpo, urgente)
  values (v_k, 'laliga', p_ahora, 'La guardia de LaLiga lleva 3 h sin mirar',
          'La última vez, ' || case when (v_ult at time zone 'Europe/Madrid')::date = (p_ahora at time zone 'Europe/Madrid')::date
                                    then 'a ' else '' end || mesa.guardia_cuando(v_ult, p_ahora) || '.', true)
  on conflict (k) do nothing;
end $$;

-- La pasada (solo la función, `service_role`), en una transacción y una a la vez (la fila de guardia_config, bloqueada):
--   1. la fuente: `ok` pone los fallos a 0; si no, uno más
--   2. ciega con 3 fallos seguidos (una vez); con la fuente otra vez bien, «vuelve» (también tras «3 h sin mirar»)
--   3. con la fuente bien, cada servicio: bloqueado sin bloqueo abierto, uno nuevo («empieza»); bloqueado con él abierto, sus
--      operadoras y `visto` al día; libre con él abierto, se cierra («termina»); `desconocido` (sin direcciones) no cambia nada
--   4. el resumen de los lunes desde las 09:00 (una vez por semana), si el almacén de Zernio o zernio.com tuvieron bloqueos
--   5. desde las 09:00, las caducidades (a 14 y a 3 días) y la copia del mes (su día y hasta 2 después); y, una vez al día, las
--      copias de fuera de casa que llevan más de 3 días sin hacerse
--   6 y 7. cada cosa, una vez (mesa.guardia_evento)
--   8. las podas (500 filas como mucho de cada una)
--   9. la pasada, en guardia_pasadas
--  10. los correos que quedan por mandar (como mucho 10, los más viejos primero) y para quién (`para`: el correo de Kevin, el único
--      de public.duenos; con ninguno o varios, null, y la función no manda)
-- `pasada`: {ahora?, fuente: ok|caida|forma, servicios?: {portal: {estado, operadores, desde}, …}, ms?}. `ahora` (null: la hora
-- del servidor) solo se fija en pruebas; en el real, como mucho 5 min de diferencia. Una forma mala: `forma`, sin tocar nada.
create or replace function public.mesa_guardia_pasada(pasada jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  p jsonb := mesa_guardia_pasada.pasada;
  v_srvs constant text[] := array['portal', 'mesa', 'nube', 'r2', 'zernio'];
  v_ahora timestamptz;
  v_fuente text;
  v_ms integer;
  c mesa.guardia_config;
  v_ultok timestamptz;
  v_loc timestamp;
  v_hoy date;
  v_ev jsonb := '[]'::jsonb;
  v_estados jsonb := '{}'::jsonb;
  e jsonb;
  s text;
  x jsonb;
  v_est text;
  v_ops text[];
  v_desde timestamptz;
  v_abierto boolean;
  b mesa.guardia_bloqueos;
  v_lunes timestamp;
  v_ini timestamptz;
  v_fin timestamptz;
  v_lineas text;
  d mesa.caducidades;
  v_dias integer;
  v_mes date;
  v_obj date;
  i integer;
  v_correos jsonb;
  v_para text;
begin
  if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text) > 16384 then
    return mesa.rechazo('forma', 400, 'pasada: un objeto {ahora?, fuente, servicios?, ms?} (16 KB como mucho)');
  end if;
  if exists (select 1 from jsonb_object_keys(p) q where q not in ('ahora', 'fuente', 'servicios', 'ms')) then
    return mesa.rechazo('forma', 400, 'pasada: solo ahora, fuente, servicios y ms');
  end if;
  v_fuente := case when jsonb_typeof(p -> 'fuente') = 'string' then p ->> 'fuente' end;
  if v_fuente is null or v_fuente not in ('ok', 'caida', 'forma') then
    return mesa.rechazo('forma', 400, 'pasada.fuente: ok, caida o forma');
  end if;
  if coalesce(jsonb_typeof(p -> 'ahora'), 'null') = 'null' then
    v_ahora := now();
  else
    v_ahora := case when jsonb_typeof(p -> 'ahora') = 'string' then mesa.hora_ok(p ->> 'ahora') end;
    if v_ahora is null then return mesa.rechazo('forma', 400, 'pasada.ahora: una hora ISO'); end if;
    if to_regclass('mesa.guardia_pruebas') is null and abs(extract(epoch from v_ahora - now())) > 300 then
      return mesa.rechazo('forma', 400, 'pasada.ahora: solo en el proyecto de pruebas se fija la hora de la pasada');
    end if;
  end if;
  if coalesce(jsonb_typeof(p -> 'ms'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'ms') <> 'number' then return mesa.rechazo('forma', 400, 'pasada.ms: de 0 a 3600000'); end if;
    if (p ->> 'ms')::numeric not between 0 and 3600000 then return mesa.rechazo('forma', 400, 'pasada.ms: de 0 a 3600000'); end if;
    v_ms := round((p ->> 'ms')::numeric)::integer;
  end if;
  if v_fuente = 'ok' then
    if jsonb_typeof(p -> 'servicios') is distinct from 'object' then
      return mesa.rechazo('forma', 400, 'pasada.servicios: un objeto {portal, mesa, nube, r2, zernio}');
    end if;
    for s, x in select j.key, j.value from jsonb_each(p -> 'servicios') j loop
      if not (s = any (v_srvs)) then return mesa.rechazo('forma', 400, 'pasada.servicios: solo portal, mesa, nube, r2 y zernio'); end if;
      if jsonb_typeof(x) is distinct from 'object' then return mesa.rechazo('forma', 400, format('pasada.servicios.%s: un objeto {estado, operadores, desde}', s)); end if;
      if coalesce(x ->> 'estado', '') not in ('libre', 'bloqueado', 'desconocido') then
        return mesa.rechazo('forma', 400, format('pasada.servicios.%s.estado: libre, bloqueado o desconocido', s));
      end if;
      if coalesce(jsonb_typeof(x -> 'operadores'), 'array') <> 'array' then
        return mesa.rechazo('forma', 400, format('pasada.servicios.%s.operadores: una lista de nombres (50 como mucho)', s));
      end if;
      if jsonb_array_length(coalesce(x -> 'operadores', '[]'::jsonb)) > 50
         or exists (select 1 from jsonb_array_elements(coalesce(x -> 'operadores', '[]'::jsonb)) o where jsonb_typeof(o) <> 'string') then
        return mesa.rechazo('forma', 400, format('pasada.servicios.%s.operadores: una lista de nombres (50 como mucho)', s));
      end if;
      if coalesce(jsonb_typeof(x -> 'desde'), 'null') <> 'null' and mesa.hora_ok(x ->> 'desde') is null then
        return mesa.rechazo('forma', 400, format('pasada.servicios.%s.desde: una hora ISO o null', s));
      end if;
    end loop;
  end if;

  -- 1 y 2. La fuente, ciega y «vuelve».
  insert into mesa.guardia_config (id) values (true) on conflict (id) do nothing;
  select * into c from mesa.guardia_config g where g.id for update;
  v_ultok := c.ultima_ok;
  if v_fuente = 'ok' then
    c.fallos := 0;
    c.primer_fallo := null;
    c.ultima_ok := v_ahora;
  else
    if c.fallos = 0 then c.primer_fallo := v_ahora; end if;
    c.fallos := least(c.fallos + 1, 1000000);
  end if;
  c.ultima := v_ahora;
  if v_fuente <> 'ok' and c.fallos >= 3 and c.ciega_desde is null then
    c.ciega_desde := c.primer_fallo;
    e := mesa.guardia_evento('ciega', 'ciega|' || mesa.guardia_iso(c.primer_fallo), v_ahora,
                             jsonb_build_object('desde', c.primer_fallo, 'fuente', v_fuente));
    if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
  elsif v_fuente = 'ok' and (c.ciega_desde is not null or c.parada_avisada is not null) then
    -- Sin mirar desde: con «ciega», su primer fallo; tras «3 h sin mirar», la última pasada buena.
    e := mesa.guardia_evento('vuelve', 'vuelve|' || mesa.guardia_iso(coalesce(c.ciega_desde, c.parada_avisada)), v_ahora,
                             jsonb_build_object('desde', coalesce(c.ciega_desde, v_ultok, c.encendida_desde, c.parada_avisada)));
    if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
    c.ciega_desde := null;
    c.parada_avisada := null;
  end if;

  -- 3. Cada servicio (solo con la fuente bien: una lectura fallida nunca es «libre», lección 94).
  if v_fuente = 'ok' then
    foreach s in array v_srvs loop
      x := p -> 'servicios' -> s;
      v_est := coalesce(x ->> 'estado', 'desconocido');
      v_estados := v_estados || jsonb_build_object(s, v_est);
      continue when v_est = 'desconocido';
      select * into b from mesa.guardia_bloqueos g where g.servicio = s and g.hasta is null for update;
      v_abierto := found;
      if v_est = 'bloqueado' then
        select coalesce(array_agg(y.o order by y.o), '{}') into v_ops
          from (select z.o from (select distinct btrim(left(btrim(regexp_replace(t.v, '[[:space:][:cntrl:]]+', ' ', 'g')), 40)) as o
                                   from jsonb_array_elements_text(coalesce(x -> 'operadores', '[]'::jsonb)) t(v)) z
                 where z.o <> '' order by z.o limit 10) y;
        v_desde := mesa.hora_ok(x ->> 'desde');
        if v_desde is null or v_desde > v_ahora then v_desde := v_ahora; end if;
        if not v_abierto then
          insert into mesa.guardia_bloqueos (servicio, operadores, desde, visto) values (s, v_ops, v_desde, v_ahora) returning * into b;
          e := mesa.guardia_evento('empieza', 'laliga|' || s || '|' || b.id || '|empieza', v_ahora,
                 jsonb_build_object('servicio', s, 'operadores', to_jsonb(b.operadores), 'desde', b.desde));
          if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
        else
          -- Las operadoras de todo el bloqueo (las de antes y las de ahora), como mucho 10.
          update mesa.guardia_bloqueos g set visto = v_ahora,
                 operadores = (select coalesce(array_agg(u.o order by u.o), '{}')
                                 from (select distinct w.o from unnest(b.operadores || v_ops) w(o) order by w.o limit 10) u)
           where g.id = b.id;
        end if;
      elsif v_est = 'libre' and v_abierto then
        update mesa.guardia_bloqueos g set hasta = greatest(v_ahora, g.desde) where g.id = b.id returning * into b;
        e := mesa.guardia_evento('termina', 'laliga|' || s || '|' || b.id || '|termina', v_ahora,
               jsonb_build_object('servicio', s, 'operadores', to_jsonb(b.operadores), 'desde', b.desde, 'hasta', b.hasta));
        if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
      end if;
    end loop;
  end if;

  -- 4. El resumen de los lunes (hora de Madrid): los bloqueos del almacén de Zernio y de zernio.com que empezaron la semana
  -- anterior (del lunes a las 00:00 al lunes siguiente a las 00:00) y los que siguen abiertos: uno que cruza el lunes sale una vez.
  v_loc := v_ahora at time zone 'Europe/Madrid';
  v_hoy := v_loc::date;
  v_lunes := date_trunc('week', v_loc);
  v_fin := v_lunes at time zone 'Europe/Madrid';
  if extract(isodow from v_loc) = 1 and v_loc::time >= time '09:00' and (c.semanal is null or c.semanal < v_fin) then
    c.semanal := v_ahora;
    v_ini := (v_lunes - interval '7 days') at time zone 'Europe/Madrid';
    select string_agg(q.l, E'\n' order by q.o, q.n) into v_lineas
      from (select g.desde as o, g.id as n,
                   '· ' || mesa.guardia_dia((g.desde at time zone 'Europe/Madrid')::date, true) || ', '
                   || case when g.hasta is null
                             then 'desde las ' || to_char(g.desde at time zone 'Europe/Madrid', 'HH24:MI') || ', sigue'
                           when (g.hasta at time zone 'Europe/Madrid')::date = (g.desde at time zone 'Europe/Madrid')::date
                             then to_char(g.desde at time zone 'Europe/Madrid', 'HH24:MI') || '–' || to_char(g.hasta at time zone 'Europe/Madrid', 'HH24:MI')
                                  || ' (' || mesa.guardia_duracion(g.desde, g.hasta) || ')'
                           else to_char(g.desde at time zone 'Europe/Madrid', 'HH24:MI') || ' – '
                                || mesa.guardia_dia((g.hasta at time zone 'Europe/Madrid')::date, true) || ', '
                                || to_char(g.hasta at time zone 'Europe/Madrid', 'HH24:MI') || ' (' || mesa.guardia_duracion(g.desde, g.hasta) || ')' end
                   || ': ' || mesa.guardia_txt(g.servicio, 'nombre')
                   || case when cardinality(g.operadores) > 0 then ' · ' || mesa.guardia_lista(g.operadores) else '' end as l
              from mesa.guardia_bloqueos g
             where g.servicio in ('r2', 'zernio') and ((g.desde >= v_ini and g.desde < v_fin) or g.hasta is null)
             order by g.desde, g.id limit 40) q;
    if v_lineas is not null then
      e := mesa.guardia_evento('semana', 'semana|' || to_char(v_lunes, 'YYYY-MM-DD'), v_ahora,
             jsonb_build_object('texto', E'Lo que LaLiga bloqueó estos 7 días y no te avisa al momento:\n\n' || v_lineas));
      if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
    end if;
  end if;

  -- 5. Las caducidades y la copia del mes, desde las 09:00 (hora de Madrid), por días de Madrid.
  if v_loc::time >= time '09:00' then
    for d in select * from mesa.caducidades q where q.fecha is not null order by q.id loop
      if d.cada is null then
        v_dias := d.fecha - v_hoy;
        if v_dias between 1 and 14 then
          e := mesa.guardia_evento('caduca', 'caduca|' || d.id || '|' || to_char(d.fecha, 'YYYY-MM-DD') || '|'
                                   || case when v_dias <= 3 then '3' else '14' end, v_ahora,
                 jsonb_build_object('nombre', d.nombre, 'fecha', d.fecha, 'que', d.que, 'dias', v_dias));
          if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
        end if;
      else
        -- Su día de este mes (un 31, el último del mes) y hasta 2 días después; también el del mes anterior, si aún dura.
        for i in 0..1 loop
          v_mes := (date_trunc('month', v_hoy::timestamp) - make_interval(months => i))::date;
          v_obj := v_mes + (least(extract(day from d.fecha)::integer,
                                  extract(day from (v_mes + interval '1 month' - interval '1 day'))::integer) - 1);
          if v_hoy between v_obj and v_obj + 2 then
            e := mesa.guardia_evento('copia', 'copia|' || d.id || '|' || to_char(v_mes, 'YYYY-MM'), v_ahora,
                   jsonb_build_object('nombre', d.nombre, 'que', d.que));
            if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
          end if;
        end loop;
      end if;
    end loop;
    -- En su propio bloque: un fallo aquí nunca para la guardia (lección 257)
    begin
      x := mesa.copia_aviso(v_ahora);
      if x is not null then
        e := mesa.guardia_evento('sin_copia', 'sin_copia|' || to_char(v_hoy, 'YYYY-MM-DD'), v_ahora, x);
        if e is not null then v_ev := v_ev || jsonb_build_array(e); end if;
      end if;
    exception when others then
      raise warning 'copia_aviso: %', sqlerrm;
    end;
  end if;

  update mesa.guardia_config g set ultima = c.ultima, ultima_ok = c.ultima_ok, fallos = c.fallos, primer_fallo = c.primer_fallo,
         ciega_desde = c.ciega_desde, parada_avisada = c.parada_avisada, semanal = c.semanal
   where g.id;

  -- 8. Las podas, por la hora del servidor (nunca por la de la pasada, que en pruebas puede ser otra).
  delete from mesa.guardia_pasadas where id in (
    select q.id from mesa.guardia_pasadas q where q.hora < now() - interval '30 days' order by q.hora limit 500);
  delete from mesa.guardia_correos where k in (
    select q.k from mesa.guardia_correos q where q.creado < now() - interval '60 days' order by q.creado limit 500);
  delete from mesa.avisos_cola where k in (
    select q.k from mesa.avisos_cola q where q.t < now() - interval '60 days' order by q.t limit 500);
  delete from mesa.guardia_hechos where k in (
    select q.k from mesa.guardia_hechos q where q.hora < now() - interval '400 days' order by q.hora limit 500);
  delete from mesa.guardia_bloqueos where id in (
    select q.id from mesa.guardia_bloqueos q where q.hasta < now() - interval '400 days' order by q.hasta limit 500);

  -- 9. La pasada (sin IP: el estado de cada servicio).
  insert into mesa.guardia_pasadas (fuente, detalle)
  values (v_fuente, jsonb_strip_nulls(jsonb_build_object('fuente', v_fuente, 'servicios', v_estados, 'ms', v_ms)));

  -- 10. Los correos que quedan y para quién. Se reservan al darlos: otra pasada en los 5 min siguientes no los da (no salen dos veces).
  with q as (select g.k from mesa.guardia_correos g
              where g.enviado is null and g.intentos < 5 and g.creado > now() - interval '24 hours'
                and (g.reservado is null or g.reservado < now() - interval '5 minutes')
              order by g.creado, g.k limit 10),
       u as (update mesa.guardia_correos g set reservado = now() from q where g.k = q.k returning g.k, g.asunto, g.texto, g.creado)
  select coalesce(jsonb_agg(jsonb_build_object('k', u.k, 'asunto', u.asunto, 'texto', u.texto) order by u.creado, u.k), '[]'::jsonb)
    into v_correos from u;
  select case when count(*) = 1 then min(u.email) end into v_para
    from public.duenos o join auth.users u on u.id = o.user_id;
  return jsonb_build_object('ok', true, 'hora', now(), 'ahora', v_ahora, 'fuente', v_fuente, 'servicios', v_estados,
    'eventos', v_ev, 'correos', v_correos, 'para', v_para);
end $$;

-- Lo que hizo la función con los correos: `enviados` (el servidor dijo 250), `fallidos` ([{k, paso}]: un intento más y el paso
-- en que falló, nunca lo que contestó el servidor) y, solo en pruebas, `pruebas` (no se envían: quedan como enviados, «pruebas»).
-- Un correo que llega a 5 intentos ya no se intenta más: se avisa, una vez al día (`correo|<día de Madrid>`), en la actividad
-- (`guardia_correo` {paso}) y en el iPhone (nunca por correo).
create or replace function public.mesa_guardia_correos_hecho(hecho jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  h jsonb := mesa_guardia_correos_hecho.hecho;
  v_campo text;
  n_env integer;
  n_fal integer;
  n_pru integer;
  v_paso text;
  e jsonb;
begin
  if jsonb_typeof(h) is distinct from 'object' then return mesa.rechazo('forma', 400, 'hecho: un objeto {enviados, fallidos, pruebas}'); end if;
  foreach v_campo in array array['enviados', 'fallidos', 'pruebas'] loop
    if coalesce(jsonb_typeof(h -> v_campo), 'array') <> 'array' then
      return mesa.rechazo('forma', 400, format('hecho.%s: una lista (como mucho 100)', v_campo));
    end if;
    if jsonb_array_length(coalesce(h -> v_campo, '[]'::jsonb)) > 100 then
      return mesa.rechazo('forma', 400, format('hecho.%s: una lista (como mucho 100)', v_campo));
    end if;
  end loop;
  if jsonb_array_length(coalesce(h -> 'pruebas', '[]'::jsonb)) > 0 and to_regclass('mesa.guardia_pruebas') is null then
    return mesa.rechazo('forma', 400, 'hecho.pruebas: solo en el proyecto de pruebas');
  end if;
  update mesa.guardia_correos g set enviado = now(), error = null
   where g.enviado is null and g.k in (select v from jsonb_array_elements_text(coalesce(h -> 'enviados', '[]'::jsonb)) v);
  get diagnostics n_env = row_count;
  with u as (
    update mesa.guardia_correos g
       set intentos = least(g.intentos + 1, 1000),
           error = coalesce(left(nullif(btrim(regexp_replace(coalesce(f.paso, ''), '[[:cntrl:]]+', ' ', 'g')), ''), 200), 'sin paso')
      from (select distinct on (x ->> 'k') x ->> 'k' as k, x ->> 'paso' as paso
              from jsonb_array_elements(coalesce(h -> 'fallidos', '[]'::jsonb)) x
             where jsonb_typeof(x) = 'object' order by x ->> 'k') f
     where g.enviado is null and g.k = f.k
    returning g.k, g.intentos, g.error)
  select (select count(*) from u)::integer, (select u.error from u where u.intentos >= 5 order by u.k limit 1) into n_fal, v_paso;
  if v_paso is not null then
    e := mesa.guardia_evento('correo', 'correo|' || to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM-DD'), now(),
                             jsonb_build_object('paso', v_paso));
  end if;
  update mesa.guardia_correos g set enviado = now(), error = 'pruebas'
   where g.enviado is null and g.k in (select v from jsonb_array_elements_text(coalesce(h -> 'pruebas', '[]'::jsonb)) v);
  get diagnostics n_pru = row_count;
  return jsonb_build_object('ok', true, 'hora', now(), 'enviados', n_env, 'fallidos', n_fal, 'pruebas', n_pru, 'aviso', e is not null);
end $$;

-- Nada para nadie salvo la función (`service_role`, con la clave secreta); los ayudantes, para nadie (lección 258).
revoke all on function mesa.guardia_operadores_ok(text[]), mesa.guardia_iso(timestamptz), mesa.guardia_txt(text, text),
  mesa.guardia_lista(text[]), mesa.guardia_dia(date, boolean), mesa.guardia_cuando(timestamptz, timestamptz),
  mesa.guardia_duracion(timestamptz, timestamptz), mesa.guardia_evento(text, text, timestamptz, jsonb), mesa.guardia_vigilar(timestamptz)
  from public, anon, authenticated, service_role;
revoke all on function public.mesa_guardia_pasada(jsonb), public.mesa_guardia_correos_hecho(jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.mesa_guardia_pasada(jsonb), public.mesa_guardia_correos_hecho(jsonb) to service_role;

-- ───────────────────────── Los vídeos de los reels (esquema 10, lote 7 de «Mesa 7.0», D-597) ─────────────────────────
-- La función `videos` (servidor/funciones/videos.ts, sin JWT, su llave VIDEOS_LLAVE), que despierta cada día la tarea
-- `mesa-videos` (servidor/videos-tarea.sql), pregunta aquí qué vídeos borrar (`mesa_videos_pendientes`), los borra del almacén
-- `videos` por la API de Storage con la clave secreta (nunca un `delete` en storage.objects: no borra el archivo) y apunta lo hecho
-- (`mesa_videos_hecho`): en el registro, `borrado`; en el portal, la referencia vaciada; y una fila en la actividad
-- (`videos_borrados`; si algo falla, `videos_fallo`, que la Mesa enseña en «Avisos» desde el lote 8). La regla (decisión de Kevin
-- del 3/12/2026: «el mes actual y uno atrás»), con el mes de Madrid: los vídeos de un mes de dos meses atrás o antes, estén como
-- estén (el 1 de enero, los de noviembre; diciembre y enero se quedan); los quitados hace más de dos días que ya no nombra ninguna
-- fila de `publicaciones`; y los archivos del almacén sin registro vivo de más de dos días (una subida cortada). Lo que no se ha
-- enviado se queda mientras su mes valga. Las tablas son del portal (`servidor/esquema.sql`, que aplica `tools/web.mjs videos`):
-- sin ellas, la pasada lo dice. En pruebas (`mesa.videos_pruebas`, de servidor/videos-pruebas.sql) la pasada puede fijar su
-- «ahora»; en el real, como mucho 5 min de diferencia con la hora del servidor. Solo `service_role` las llama (la función).
-- Cada pasada que llega a la base, borre o no, deja su hora en `mesa.videos_pasada` (`ultima`; sin fallo, también `bien`): así se
-- sabe si la tarea lleva días sin correr (una llave que no cuadra, la función sin desplegar, pg_cron parado no dejan otro rastro).

create table if not exists mesa.videos_pasada (
  id     boolean primary key default true check (id),
  ultima timestamptz not null,
  bien   timestamptz
);
alter table mesa.videos_pasada enable row level security;
revoke all on mesa.videos_pasada from public, anon, authenticated, service_role;

-- Qué borrar, como mucho 500 por pasada (con `mas`, quedan más para la siguiente). Solo lee.
create or replace function public.mesa_videos_pendientes(pasada jsonb) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  p jsonb := coalesce(mesa_videos_pendientes.pasada, '{}'::jsonb);
  v_ahora timestamptz;
  v_corte text;
  v_lista jsonb;
  v_n integer;
  v_tope constant integer := 500;
begin
  if jsonb_typeof(p) <> 'object' or exists (select 1 from jsonb_object_keys(p) q where q <> 'ahora') then
    return mesa.rechazo('forma', 400, 'pasada: un objeto {ahora?}');
  end if;
  if coalesce(jsonb_typeof(p -> 'ahora'), 'null') = 'null' then
    v_ahora := now();
  else
    v_ahora := case when jsonb_typeof(p -> 'ahora') = 'string' then mesa.hora_ok(p ->> 'ahora') end;
    if v_ahora is null then return mesa.rechazo('forma', 400, 'pasada.ahora: una hora ISO'); end if;
    if to_regclass('mesa.videos_pruebas') is null and abs(extract(epoch from v_ahora - now())) > 300 then
      return mesa.rechazo('forma', 400, 'pasada.ahora: solo en el proyecto de pruebas se fija la hora de la pasada');
    end if;
  end if;
  if to_regclass('public.videos') is null or to_regclass('public.publicaciones') is null
     or not exists (select 1 from information_schema.columns c
                     where c.table_schema = 'public' and c.table_name = 'publicaciones' and c.column_name = 'video') then
    return mesa.rechazo('sin_tablas', 500, 'faltan el registro o la columna de los vídeos (node tools/web.mjs videos …)');
  end if;
  -- lo de dos meses atrás o antes, por el mes de Madrid de «ahora»
  v_corte := to_char(date_trunc('month', v_ahora at time zone 'Europe/Madrid') - interval '2 months', 'YYYY-MM');
  execute $q$
    select coalesce(jsonb_agg(jsonb_build_object('ruta', x.ruta, 'motivo', x.motivo, 'peso', x.peso) order by x.orden, x.ruta), '[]'::jsonb),
           count(*)::integer
      from (select t.* from (
              select v.ruta, 'mes'::text as motivo, 1 as orden, coalesce((o.metadata ->> 'size')::bigint, v.peso) as peso
                from public.videos v left join storage.objects o on o.bucket_id = 'videos' and o.name = v.ruta
               where v.borrado is null and v.mes <= $1
                 -- una fila que lo nombra con un mes posterior lo guarda (si la Mesa movió el reel sin cambiar el registro)
                 and not exists (select 1 from public.publicaciones pu where pu.video ->> 'ruta' = v.ruta and pu.mes > $1)
              union all
              select v.ruta, 'quitado', 2, coalesce((o.metadata ->> 'size')::bigint, v.peso)
                from public.videos v left join storage.objects o on o.bucket_id = 'videos' and o.name = v.ruta
               where v.borrado is null and v.mes > $1 and v.quitado is not null and v.quitado < $2 - interval '2 days'
                 and not exists (select 1 from public.publicaciones pu where pu.video ->> 'ruta' = v.ruta)
              union all
              select o.name, 'huerfano', 3, (o.metadata ->> 'size')::bigint
                from storage.objects o
               where o.bucket_id = 'videos' and o.created_at < $2 - interval '2 days'
                 -- solo con la forma de un vídeo de la Mesa: otro nombre (p. ej. lo que deja el panel de Supabase) no se toca ni
                 -- para la lista entera
                 and o.name ~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$'
                 and not exists (select 1 from public.videos v where v.ruta = o.name and v.borrado is null)
                 -- uno que nombra una publicación de un mes que vale está en uso aunque le falte el registro (de un mes que ya
                 -- no vale, se borra como su mes, y su referencia se vacía)
                 and not exists (select 1 from public.publicaciones pu where pu.video ->> 'ruta' = o.name and pu.mes > $1)
            ) t order by t.orden, t.ruta limit $3) x
  $q$ into v_lista, v_n using v_corte, v_ahora, v_tope + 1;
  return jsonb_build_object('ok', true, 'ahora', to_char(v_ahora at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'corte', v_corte,
    'lista', case when v_n > v_tope then (select jsonb_agg(e.v order by e.i) from jsonb_array_elements(v_lista) with ordinality e(v, i) where e.i <= v_tope) else v_lista end,
    'mas', v_n > v_tope);
end $$;

-- Lo hecho en una pasada: `borrados` [{ruta, motivo, peso, archivo}] (`archivo`: si salió del almacén; un registro de un mes viejo
-- puede no tener archivo y no suma peso) y, si algo falló, `fallo` (el paso: `lista`, `almacen`, `base`…). Marca `borrado` en el registro, vacía la referencia en el portal (sin que cuente como un envío de Kevin:
-- `portal.desde_videos`) y deja su fila en la actividad. Poda del registro lo borrado hace más de 90 días, como la actividad.
create or replace function public.mesa_videos_hecho(hecho jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  h jsonb := coalesce(mesa_videos_hecho.hecho, '{}'::jsonb);
  b jsonb;
  v_rutas text[] := '{}';
  v_mes integer := 0;
  v_quit integer := 0;
  v_huer integer := 0;
  v_bytes bigint := 0;
  v_reg integer := 0;
  v_refs integer := 0;
  v_fallo text;
begin
  if jsonb_typeof(h) <> 'object' or octet_length(h::text) > 262144
     or exists (select 1 from jsonb_object_keys(h) q where q not in ('borrados', 'fallo', 'pendientes')) then
    return mesa.rechazo('forma', 400, 'hecho: un objeto {borrados?, fallo?, pendientes?} (256 KB como mucho)');
  end if;
  if coalesce(jsonb_typeof(h -> 'borrados'), 'null') not in ('null', 'array') or jsonb_array_length(coalesce(h -> 'borrados', '[]')) > 1000 then
    return mesa.rechazo('forma', 400, 'hecho.borrados: una lista de 1000 como mucho');
  end if;
  for b in select e from jsonb_array_elements(coalesce(h -> 'borrados', '[]'::jsonb)) e loop
    if jsonb_typeof(b) <> 'object' or jsonb_typeof(b -> 'ruta') <> 'string'
       or (b ->> 'ruta') !~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$'
       or coalesce(b ->> 'motivo', '') not in ('mes', 'quitado', 'huerfano')
       or coalesce(jsonb_typeof(b -> 'archivo'), 'boolean') <> 'boolean' then
      return mesa.rechazo('forma', 400, 'hecho.borrados: {ruta, motivo: mes|quitado|huerfano, peso?, archivo?}');
    end if;
    v_rutas := v_rutas || (b ->> 'ruta');
    if b ->> 'motivo' = 'mes' then v_mes := v_mes + 1; elsif b ->> 'motivo' = 'quitado' then v_quit := v_quit + 1; else v_huer := v_huer + 1; end if;
    if jsonb_typeof(b -> 'peso') = 'number' and (b ->> 'peso')::numeric between 0 and 524288000 and coalesce((b ->> 'archivo')::boolean, true) then
      v_bytes := v_bytes + (b ->> 'peso')::numeric::bigint;
    end if;
  end loop;
  v_fallo := case when jsonb_typeof(h -> 'fallo') = 'string' then left(h ->> 'fallo', 40) end;
  if v_fallo is not null and v_fallo !~ '^[a-z_]{1,40}$' then v_fallo := 'otro'; end if;

  if cardinality(v_rutas) > 0 then
    perform set_config('portal.desde_videos', '1', true);
    update public.videos v set borrado = now() where v.ruta = any (v_rutas) and v.borrado is null;
    get diagnostics v_reg = row_count;
    update public.publicaciones pu set video = null where pu.video is not null and pu.video ->> 'ruta' = any (v_rutas);
    get diagnostics v_refs = row_count;
    perform set_config('portal.desde_videos', '', true);
    perform mesa.apuntar('videos_borrados', null, jsonb_build_object('mes', v_mes, 'quitados', v_quit, 'huerfanos', v_huer,
      'bytes', v_bytes, 'referencias', v_refs));
  end if;
  if v_fallo is not null then
    perform mesa.apuntar('videos_fallo', null, jsonb_build_object('paso', v_fallo,
      'pendientes', case when jsonb_typeof(h -> 'pendientes') = 'number' then least(greatest((h ->> 'pendientes')::numeric, 0), 100000)::integer end));
  end if;
  insert into mesa.videos_pasada (id, ultima, bien) values (true, now(), case when v_fallo is null then now() end)
  on conflict (id) do update set ultima = excluded.ultima, bien = coalesce(excluded.bien, mesa.videos_pasada.bien);
  if to_regclass('public.videos') is not null then   -- sin el registro (la pasada lo dijo con `sin_tablas`), la hora se apunta igual
    perform set_config('portal.desde_videos', '1', true);
    execute 'delete from public.videos v where v.borrado is not null and v.borrado < now() - interval ''90 days''';
    perform set_config('portal.desde_videos', '', true);
  end if;
  return jsonb_build_object('ok', true, 'registro', v_reg, 'referencias', v_refs);
end $$;

-- Nada para nadie salvo la función (`service_role`, con la clave secreta), lección 258.
revoke all on function public.mesa_videos_pendientes(jsonb), public.mesa_videos_hecho(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.mesa_videos_pendientes(jsonb), public.mesa_videos_hecho(jsonb) to service_role;

-- ───────────────────────── El buzón: lo que Finanzas pide a la Mesa (esquema 12, «Sin frontera», lote 4, D-846) ─────────────────
-- Finanzas y Personal no escribe en la Mesa: deja aquí una petición y la aplica la Mesa que tiene el turno, con sus reglas. El
-- servidor solo guarda y ordena; no sabe qué es una tarea ni un cobro (qué campos vale pedir y si entran lo decide el núcleo de la Mesa).
--   · Una petición: `{id, desde, op}`. `id` lo pone quien la deja (de 8 a 64 letras, cifras, - o _): dejarla dos veces es dejarla una.
--     `desde`, la versión de la Mesa que la entiende. `op`, la operación del iPhone tal cual: `{campo, slot, valor, visto}`.
--   · `clave`: la cosa que toca (su `slot`; el aviso de una tarea, `tar|tk…`, es de su tarea). Las de una misma cosa van en fila, en el
--     orden en que se dejaron: `mesa_buzon_tomar` solo da la primera de cada una, y la siguiente no sale hasta que esa está resuelta.
--     Así una petición repetida tras un corte se reconoce sola (lo que pedía ya está) y nunca se aplica encima de la que la seguía.
--   · Acaba `hecha` o `rechazada`, con su `respuesta` (lo que diga la Mesa: su frase, lo que hay ahora…). Al borrar una tarea, la
--     respuesta lleva además `rec`, el registro entero como estaba arriba, para poder devolverla (`tareaDevolver`).
--   · Deja y mira Kevin con su sesión, desde cualquiera de las dos apps, sin decir aparato: la misma puerta que la Mesa (su cuenta y
--     el código de su app; decidido por Kevin el 27/12/2026). Tomar y resolver, solo quien tiene la Mesa, con su turno.
--   · Lo resuelto se quita a los 30 días (al dejar otra, como mucho 200 por llamada). Lo que espera no se quita nunca.
create table if not exists mesa.buzon (
  n           bigint generated always as identity primary key,   -- el orden en que se dejaron (se confirma en orden: bloqueo de `mesa_buzon_dejar`)
  id          text not null unique check (id ~ '^[A-Za-z0-9_-]{8,64}$'),
  op          jsonb not null check (jsonb_typeof(op) = 'object'),
  clave       text not null check (char_length(clave) between 1 and 200),
  desde       text not null check (desde ~ '^[0-9]{1,4}\.[0-9]{1,4}$'),
  dejada      timestamptz not null default now(),
  estado      text not null default 'espera' check (estado in ('espera', 'hecha', 'rechazada')),
  resuelta    timestamptz,
  respuesta   jsonb,
  vista       timestamptz,                                        -- la rechazada que Kevin ya ha visto (`mesa_buzon_ver`, `vistas`)
  dispositivo text,                                               -- quién la resolvió, con qué turno y qué versión
  turno       bigint,
  app         text,
  check ((estado = 'espera') = (resuelta is null))
);
create index if not exists buzon_espera on mesa.buzon (clave, n) where estado = 'espera';
create index if not exists buzon_resuelta on mesa.buzon (resuelta) where resuelta is not null;
revoke all on mesa.buzon from public, anon, authenticated, service_role;
revoke all on sequence mesa.buzon_n_seq from public, anon, authenticated, service_role;
alter table mesa.buzon enable row level security;

-- Lo que toca una petición: su `slot`; el de un aviso lleva delante de qué es (`tar|tk…`) y va con su cosa.
create or replace function mesa.buzon_clave(p_slot text) returns text
  language sql immutable set search_path = '' as $$
  select coalesce(nullif(regexp_replace(p_slot, '^(pub|his|tar|ent|cmp|cob)\|', ''), ''), p_slot);
$$;
-- Una petición como la ven las dos apps. `hace`, en segundos según el servidor.
create or replace function mesa.buzon_json(b mesa.buzon) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'n', b.n, 'op', b.op, 'desde', b.desde, 'estado', b.estado, 'dejada', b.dejada, 'hace', mesa.hace(b.dejada))
    || case when b.estado = 'espera' then '{}'::jsonb else jsonb_build_object('resuelta', b.resuelta, 'respuesta', coalesce(b.respuesta, '{}'::jsonb), 'vista', b.vista is not null) end;
$$;
revoke all on function mesa.buzon_clave(text), mesa.buzon_json(mesa.buzon) from public, anon, authenticated, service_role;

-- Dejar peticiones: de 1 a 200, en el orden de la lista. O entran todas o ninguna (rechazo `forma` o `tope`). Una que ya estaba,
-- igual, se contesta como está (también si ya se resolvió); con el mismo `id` y otra cosa dentro, `forma`.
create or replace function public.mesa_buzon_dejar(peticiones jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_cuantas constant integer := 200;       -- por llamada
  c_op      constant integer := 262144;    -- 256 KB por petición
  c_todas   constant integer := 2097152;   -- 2 MB la llamada
  c_espera  constant integer := 5000;      -- esperando a la vez
  v_fn constant text := 'mesa_buzon_dejar';
  v_l jsonb := mesa_buzon_dejar.peticiones;
  v_n integer;
  v_tam bigint;
  i integer := 0;
  p jsonb;
  b mesa.buzon;
  v_nuevas integer := 0;
  v_res jsonb[] := '{}';
  v_err jsonb;
begin
  v_err := mesa.puerta(v_fn, null);
  if v_err is not null then return v_err; end if;
  if jsonb_typeof(v_l) is distinct from 'array' then
    return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400, 'peticiones: una lista'));
  end if;
  v_n := jsonb_array_length(v_l);
  if v_n = 0 then return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400, 'peticiones: la lista está vacía')); end if;
  v_tam := octet_length(v_l::text);
  if v_n > c_cuantas or v_tam > c_todas then
    return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, format('como mucho %s peticiones y 2 MB por llamada', c_cuantas),
      jsonb_build_object('tope', 'peticiones', 'maximo', c_cuantas, 'tiene', v_n)), jsonb_build_object('tope', 'peticiones', 'tiene', v_n));
  end if;
  for p in select e from jsonb_array_elements(v_l) e loop
    i := i + 1;
    if not coalesce(jsonb_typeof(p) = 'object' and jsonb_typeof(p -> 'id') = 'string' and (p ->> 'id') ~ '^[A-Za-z0-9_-]{8,64}$'
         and jsonb_typeof(p -> 'desde') = 'string' and (p ->> 'desde') ~ '^[0-9]{1,4}\.[0-9]{1,4}$'
         and jsonb_typeof(p -> 'op') = 'object'
         and jsonb_typeof(p #> '{op,campo}') = 'string' and (p #>> '{op,campo}') ~ '^[A-Za-z]{2,40}$'
         and jsonb_typeof(p #> '{op,slot}') = 'string' and char_length(p #>> '{op,slot}') between 1 and 200, false) then
      return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400,
        format('petición %s mal formada: {id (8–64), desde («5.33»), op: {campo, slot, valor, visto}}', i), jsonb_build_object('indice', i)), jsonb_build_object('indice', i));
    end if;
    v_tam := octet_length((p -> 'op')::text);
    if v_tam > c_op then
      return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, format('la petición %s pasa de 256 KB', i),
        jsonb_build_object('tope', 'op', 'maximo', c_op, 'tiene', v_tam, 'indice', i)), jsonb_build_object('tope', 'op', 'tiene', v_tam));
    end if;
  end loop;
  if (select count(distinct e ->> 'id') from jsonb_array_elements(v_l) e) <> v_n then
    return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400, 'peticiones: un id repetido en la lista'));
  end if;
  -- De una en una: quien mira «desde la primera que espera» nunca ve una de después sin haber podido ver la de antes.
  perform pg_advisory_xact_lock(hashtextextended('mesa.buzon', 0));
  for p in select e from jsonb_array_elements(v_l) e loop   -- antes de escribir nada, que ninguna diga otra cosa con un id usado
    select * into b from mesa.buzon x where x.id = p ->> 'id';
    if not found then v_nuevas := v_nuevas + 1;
    elsif b.op <> p -> 'op' or b.desde <> p ->> 'desde' then
      return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 409, 'ese id ya es de otra petición', jsonb_build_object('id', p ->> 'id')));
    end if;
  end loop;
  if v_nuevas > 0 and (select count(*) from mesa.buzon x where x.estado = 'espera') + v_nuevas > c_espera then
    return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, format('ya hay demasiadas esperando (como mucho %s)', c_espera),
      jsonb_build_object('tope', 'espera', 'maximo', c_espera)), jsonb_build_object('tope', 'espera'));
  end if;
  for p in select e from jsonb_array_elements(v_l) e loop
    select * into b from mesa.buzon x where x.id = p ->> 'id';
    if not found then
      insert into mesa.buzon (id, op, clave, desde) values (p ->> 'id', p -> 'op', mesa.buzon_clave(p #>> '{op,slot}'), p ->> 'desde') returning * into b;
    end if;
    v_res := v_res || mesa.buzon_json(b);
  end loop;
  delete from mesa.buzon where n in (select x.n from mesa.buzon x where x.resuelta < now() - interval '30 days' order by x.resuelta limit 200);
  return jsonb_build_object('ok', true, 'peticiones', to_jsonb(v_res), 'nuevas', v_nuevas, 'hora', now(), 'epoca', mesa.epoca());
end $$;

-- Ver el buzón, desde cualquier aparato de Kevin y sin turno. Siempre: `cuantas` esperan, `hace` cuánto la primera (segundos) y
-- cuántas cosas piden cada versión (`versiones`: {"5.33": 2}; de cada cosa, su primera, que es la que se puede tomar). Con `breve`, nada más (lo que mira el iPhone cada 10 s). Si no: `esperan` (las 500
-- primeras, en orden), `rechazadas` (las que Kevin aún no ha visto, las 200 primeras) y `pedidas` (las de `ids`, estén como estén).
-- `vistas`: ids de rechazadas que ya ha visto; se apuntan antes de contestar.
create or replace function public.mesa_buzon_ver(ids text[] default null, vistas text[] default null, breve boolean default false) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_fn constant text := 'mesa_buzon_ver';
  v_ids text[] := mesa_buzon_ver.ids;
  v_vistas text[] := mesa_buzon_ver.vistas;
  v_r jsonb;
  v_err jsonb;
begin
  v_err := mesa.puerta(v_fn, null);
  if v_err is not null then return v_err; end if;
  if coalesce(cardinality(v_ids), 0) > 500 or coalesce(cardinality(v_vistas), 0) > 500 then
    return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, 'como mucho 500 ids', jsonb_build_object('tope', 'ids', 'maximo', 500)), jsonb_build_object('tope', 'ids'));
  end if;
  if coalesce(cardinality(v_vistas), 0) > 0 then
    update mesa.buzon x set vista = now() where x.id = any (v_vistas) and x.estado <> 'espera' and x.vista is null;
  end if;
  select jsonb_build_object('ok', true, 'cuantas', coalesce(sum(y.c), 0), 'hace', mesa.hace(min(y.d)), 'versiones', coalesce(jsonb_object_agg(y.desde, y.p) filter (where y.p > 0), '{}'::jsonb),
      'hora', now(), 'epoca', mesa.epoca()) into v_r
    from (select z.desde, count(*) as c, count(*) filter (where z.n = z.primera) as p, min(z.dejada) as d
      from (select x.desde, x.dejada, x.n, min(x.n) over (partition by x.clave) as primera from mesa.buzon x where x.estado = 'espera') z group by z.desde) y;
  if coalesce(mesa_buzon_ver.breve, false) then return v_r; end if;
  return v_r || jsonb_build_object(
    'esperan', coalesce((select jsonb_agg(mesa.buzon_json(z) order by z.n) from (select * from mesa.buzon x where x.estado = 'espera' order by x.n limit 500) z), '[]'::jsonb),
    'rechazadas', coalesce((select jsonb_agg(mesa.buzon_json(z) order by z.n) from (select * from mesa.buzon x where x.estado = 'rechazada' and x.vista is null order by x.n limit 200) z), '[]'::jsonb),
    'pedidas', coalesce((select jsonb_agg(mesa.buzon_json(z) order by z.n) from (select * from mesa.buzon x where x.id = any (v_ids) order by x.n) z), '[]'::jsonb));
end $$;

-- Tomar lo que toca aplicar: solo quien tiene la Mesa, con su turno. De cada cosa, la primera que espera; si esa pide una Mesa más
-- nueva que `app`, ni ella ni las de detrás (`no_entiende`, cuántas cosas están así). `cuantas`, todas las que esperan. No cambia
-- nada: tomada dos veces (dos Mesas, un corte a medias) es la misma, y se resuelve una sola vez.
create or replace function public.mesa_buzon_tomar(dispositivo text, turno bigint, app text, limite integer default 100) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_fn constant text := 'mesa_buzon_tomar';
  v_yo text := mesa_buzon_tomar.dispositivo;
  v_turno bigint := mesa_buzon_tomar.turno;
  v_app text := mesa_buzon_tomar.app;
  v_lim integer := least(greatest(coalesce(mesa_buzon_tomar.limite, 100), 1), 200);
  v_det jsonb := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(mesa_buzon_tomar.app), 'turno', mesa_buzon_tomar.turno));
  v_err jsonb;
  t mesa.turno;
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, v_app);
  if v_err is null and v_turno is null then v_err := mesa.rechazo('forma', 400, 'falta el turno'); end if;
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err, v_det); end if;
  select * into t from mesa.turno x where x.id;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar(v_fn, v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  return (with primeras as (select distinct on (x.clave) x.* from mesa.buzon x where x.estado = 'espera' order by x.clave, x.n),
               pr as (select p.n, mesa.version_num(p.desde) <= mesa.version_num(v_app) as la_entiende from primeras p)
    select jsonb_build_object('ok', true,
      'peticiones', coalesce((select jsonb_agg(mesa.buzon_json(z) order by z.n) from (select b.* from mesa.buzon b join pr on pr.n = b.n where pr.la_entiende order by b.n limit v_lim) z), '[]'::jsonb),
      'no_entiende', (select count(*) from pr where not pr.la_entiende),
      'cuantas', (select count(*) from mesa.buzon x where x.estado = 'espera'), 'hora', now(), 'epoca', mesa.epoca()));
end $$;

-- Cómo acabó cada una: `hechas`, [{id, ok, respuesta}] (de 1 a 200; `ok` falso: rechazada). Solo quien tiene la Mesa, con el turno
-- bloqueado, y después de subir su cambio. Una ya resuelta se queda como estaba (`ya`); una que no existe, `no_existe`.
create or replace function public.mesa_buzon_hecho(dispositivo text, turno bigint, app text, hechas jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_resp constant integer := 262144;   -- 256 KB por respuesta
  v_fn constant text := 'mesa_buzon_hecho';
  v_yo text := mesa_buzon_hecho.dispositivo;
  v_turno bigint := mesa_buzon_hecho.turno;
  v_app text := mesa_buzon_hecho.app;
  v_l jsonb := mesa_buzon_hecho.hechas;
  v_det jsonb := jsonb_strip_nulls(jsonb_build_object('app', mesa.app_ok(mesa_buzon_hecho.app), 'turno', mesa_buzon_hecho.turno));
  v_err jsonb;
  t mesa.turno;
  b mesa.buzon;
  h jsonb;
  v_resp jsonb;
  v_rec jsonb;
  v_res jsonb[] := '{}';
begin
  v_err := mesa.puerta(v_fn, v_yo);
  if v_err is not null then return v_err; end if;
  v_err := mesa.validar(v_yo, v_app);
  if v_err is null and v_turno is null then v_err := mesa.rechazo('forma', 400, 'falta el turno'); end if;
  if v_err is null and jsonb_typeof(v_l) is distinct from 'array' then v_err := mesa.rechazo('forma', 400, 'hechas: una lista'); end if;
  if v_err is null and jsonb_array_length(v_l) not between 1 and 200 then v_err := mesa.rechazo('forma', 400, 'hechas: de 1 a 200'); end if;
  if v_err is null and exists (select 1 from jsonb_array_elements(v_l) e
       where not coalesce(jsonb_typeof(e) = 'object' and jsonb_typeof(e -> 'id') = 'string' and jsonb_typeof(e -> 'ok') = 'boolean'
         and coalesce(jsonb_typeof(e -> 'respuesta'), 'object') in ('object', 'null') and octet_length(coalesce(e -> 'respuesta', '{}'::jsonb)::text) <= c_resp, false)) then
    v_err := mesa.rechazo('forma', 400, 'cada una: {id, ok (sí o no), respuesta (un objeto de 256 KB como mucho)}');
  end if;
  if v_err is not null then return mesa.rechazar(v_fn, v_yo, v_err, v_det); end if;
  select * into t from mesa.turno x where x.id for update;
  if t.dispositivo is distinct from v_yo or t.numero <> v_turno then
    return mesa.rechazar(v_fn, v_yo,
      mesa.rechazo('turno', 423, format('la Mesa la tiene otro ordenador (turno %s)', t.numero), jsonb_build_object('turno', t.numero)), v_det);
  end if;
  for h in select e from jsonb_array_elements(v_l) e loop
    select * into b from mesa.buzon x where x.id = h ->> 'id' for update;
    if not found then v_res := v_res || jsonb_build_object('id', h ->> 'id', 'estado', 'no_existe'); continue; end if;
    if b.estado <> 'espera' then v_res := v_res || jsonb_build_object('id', b.id, 'estado', b.estado, 'ya', true); continue; end if;
    v_resp := case when jsonb_typeof(h -> 'respuesta') = 'object' then h -> 'respuesta' else '{}'::jsonb end;
    if (h ->> 'ok')::boolean and b.op ->> 'campo' = 'tareaEliminar' then   -- la tarea como estaba arriba, con sus fotos por referencia: lo que pide `tareaDevolver`
      select coalesce(r.valor, (select x.valor from mesa.historial x where x.almacen = r.almacen and x.clave = r.clave order by x.version desc, x.id desc limit 1))
        into v_rec from mesa.registros r where r.almacen = 'tareas' and r.clave = b.op ->> 'slot';
      if v_rec is not null then v_resp := v_resp || jsonb_build_object('rec', v_rec); end if;
    end if;
    update mesa.buzon x
       set estado = case when (h ->> 'ok')::boolean then 'hecha' else 'rechazada' end, resuelta = now(), respuesta = v_resp,
           dispositivo = v_yo, turno = v_turno, app = v_app
     where x.n = b.n returning * into b;
    v_res := v_res || jsonb_build_object('id', b.id, 'estado', b.estado);
  end loop;
  return jsonb_build_object('ok', true, 'resultados', to_jsonb(v_res),
    'cuantas', (select count(*) from mesa.buzon x where x.estado = 'espera'), 'hora', now(), 'epoca', mesa.epoca());
end $$;

revoke all on function public.mesa_buzon_dejar(jsonb), public.mesa_buzon_ver(text[], text[], boolean),
  public.mesa_buzon_tomar(text, bigint, text, integer), public.mesa_buzon_hecho(text, bigint, text, jsonb) from public, anon, service_role;
grant execute on function public.mesa_buzon_dejar(jsonb), public.mesa_buzon_ver(text[], text[], boolean),
  public.mesa_buzon_tomar(text, bigint, text, integer), public.mesa_buzon_hecho(text, bigint, text, jsonb) to authenticated;

-- ───────────────────────── Archivos privados ─────────────────────────
-- Almacén `mesa`: copias de trabajo de 2560 px, miniaturas, diseños, PDF de facturas y fotos de sesiones. Ruta por huella:
-- `<almacén de IndexedDB>/<sha256 de los bytes>.<ext>` (p. ej. `files/9f86…0a08.jpg`, `cfacturas/…pdf`): la misma ruta
-- siempre son los mismos bytes, así que una ruta nunca se reutiliza para otra cosa. No hay política de cambiar ni de borrar:
-- un archivo no se sobrescribe, ni se mueve, ni se borra desde la Mesa (subirlo otra vez da 409, que `supa.subir` cuenta como
-- subido; si algún día hay que borrar, con la clave secreta desde `tools/web.mjs`). Solo Kevin lee, lista y sube. Además, una
-- política restrictiva: ninguna política futura, de nadie, abre `mesa` a quien no es Kevin. Límite de 25 MB por archivo (el
-- global del proyecto es 50 MB: `tools/web.mjs mesa` lo comprueba antes).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mesa', 'mesa', false, 26214400,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mesa_ver on storage.objects;
create policy mesa_ver on storage.objects for select to authenticated
  using (bucket_id = 'mesa' and (select public.es_dueno()));
drop policy if exists mesa_subir on storage.objects;
create policy mesa_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'mesa' and (select public.es_dueno())
              and name ~ '^[a-z][a-z0-9_]{0,39}/[0-9a-f]{64}\.(jpg|png|webp|heic|heif|pdf)$');
drop policy if exists mesa_borrar on storage.objects;
drop policy if exists mesa_solo_dueno on storage.objects;
create policy mesa_solo_dueno on storage.objects as restrictive for all to public
  using (bucket_id <> 'mesa' or (select public.es_dueno()))
  with check (bucket_id <> 'mesa' or (select public.es_dueno()));

-- Almacén `originales` (esquema 14, «Varios aparatos», lote 5, D-1032): las fotos enteras, tal como salieron de la cámara. Un archivo por
-- huella, sin carpetas: `<sha256 del original>.<ext>`, la misma huella que ya lleva su referencia en cada registro. Solo los tipos
-- que admite la Mesa (JPEG, PNG y WebP) y 200 MB por archivo, lo más que deja guardar la Mesa (`LIMITE_DE_SIEMPRE`, mesa.js). Como en
-- `mesa`: solo Kevin lee, lista y sube; nadie cambia ni borra desde la Mesa, y una política restrictiva lo cierra a cualquier otra
-- que venga. El tope lo mira antes `tools/web.mjs mesa` contra el global del proyecto: en el real, si no cabe, no se aplica.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('originales', 'originales', false, 209715200, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mesa_originales_ver on storage.objects;
create policy mesa_originales_ver on storage.objects for select to authenticated
  using (bucket_id = 'originales' and (select public.es_dueno()));
drop policy if exists mesa_originales_subir on storage.objects;
create policy mesa_originales_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'originales' and (select public.es_dueno()) and name ~ '^[0-9a-f]{64}\.(jpg|png|webp)$');
drop policy if exists mesa_originales_solo_dueno on storage.objects;
create policy mesa_originales_solo_dueno on storage.objects as restrictive for all to public
  using (bucket_id <> 'originales' or (select public.es_dueno()))
  with check (bucket_id <> 'originales' or (select public.es_dueno()));

-- ───────────────────────── De quién es cada archivo y si está en la copia (esquema 14, D-1033 a D-1036) ─────────────────────────
-- Tres tablas que nadie lee ni escribe por la API:
--   · `mesa.archivos`: una fila por huella del ORIGINAL, de todo archivo que la Mesa guarda con su referencia (fotos, PDF, fotos de
--     tareas, diseños, logos). Dice dónde están sus bytes enteros: en `originales` o, si subió tal cual, en `mesa`. Una foto de la que
--     arriba solo está su copia de 2.560 px no tiene fila: su original no ha llegado.
--   · `mesa.archivos_clientes`: de qué clientes es cada uno. Aparte, porque una misma huella puede ser de varios (una collab, un logo) o
--     de ninguno (la foto de una tarea personal).
--   · `mesa.espejo`: qué hay en la copia de fuera, por almacén y ruta, con la huella calculada al bajarlo. Vale para todo lo de los
--     almacenes, no solo para los originales. LA ESCRIBE SOLO LA ORDEN DE LA COPIA: ninguna función que se pueda llamar por la API la
--     toca, y así un fallo de la Mesa nunca da por copiado lo que no lo está.
-- «En la nube y en la copia», lo que hará falta para soltar un original de un aparato, sale de cruzarlas (`mesa_archivos_ver`).
create table if not exists mesa.archivos (
  sha256   text primary key check (sha256 ~ '^[0-9a-f]{64}$'),
  tam      bigint not null check (tam > 0),
  tipo     text not null check (tipo in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf')),
  almacen  text not null check (almacen in ('originales', 'mesa')),
  ruta     text not null check (char_length(ruta) between 1 and 200 and strpos(ruta, sha256 || '.') > 0),
  llego    timestamptz not null default now(),   -- cuándo se comprobó que estaba en la nube (ese sitio, la primera vez)
  borrado  timestamptz,                          -- cuándo se borró de la nube: lo pondrá la papelera; hoy, nadie
  unique (almacen, ruta)
);
create table if not exists mesa.archivos_clientes (
  sha256   text not null references mesa.archivos (sha256) on delete cascade,
  cliente  text not null check (char_length(cliente) between 1 and 80 and cliente !~ '[[:cntrl:]]'),
  desde    timestamptz not null default now(),
  primary key (sha256, cliente)
);
create table if not exists mesa.espejo (
  almacen  text not null check (almacen ~ '^[a-z][a-z0-9_-]{0,62}$'),
  ruta     text not null check (char_length(ruta) between 1 and 1024),
  tam      bigint not null check (tam >= 0),
  sha256   text not null check (sha256 ~ '^[0-9a-f]{64}$'),   -- la calculada al bajarlo, no la que dice su nombre
  copiado  timestamptz not null,                              -- cuándo entró en la copia
  primary key (almacen, ruta)
);
revoke all on mesa.archivos, mesa.archivos_clientes, mesa.espejo from public, anon, authenticated, service_role;
alter table mesa.archivos enable row level security;
alter table mesa.archivos_clientes enable row level security;
alter table mesa.espejo enable row level security;

-- Lo que pesa un archivo en su almacén, o nulo si no está (o no ha llegado entero: sin peso).
create or replace function mesa.archivo_pesa(p_almacen text, p_ruta text) returns bigint
  language sql stable set search_path = '' as $$
  select case when o.metadata ->> 'size' ~ '^[0-9]{1,15}$' then (o.metadata ->> 'size')::bigint end
    from storage.objects o where o.bucket_id = p_almacen and o.name = p_ruta
$$;
revoke all on function mesa.archivo_pesa(text, text) from public, anon, authenticated, service_role;

-- Apuntar que unos archivos están enteros en la nube y de qué clientes son. Sin turno y desde cualquier aparato de Kevin. Cada uno:
-- `{sha256, tam, almacen, ruta, clientes: [ids]}`, con la huella y el peso del original como los sabe la Mesa. No se fía de ella:
-- mira en el almacén que la ruta existe y pesa eso, y la ruta tiene que llevar la huella del original (la de una copia de 2.560 px lleva la
-- suya: no cuela). Que los bytes sean de verdad los de esa huella lo comprueba el espejo, al bajarlos.
--   · Uno que no vale no tira a los demás: `archivos` contesta por cada uno, en el orden en que se pidieron: `{sha256, ok: true}` o
--     `{sha256, ok: false, codigo, mensaje, …}` con `codigo` `forma`, `no_esta` (no hay nada en esa ruta) o `peso` (`arriba`, lo que pesa allí).
--   · Apuntarlo otra vez igual no cambia nada, y sus clientes se suman: quien sube una foto sabe de quién es la suya, no de quién más es.
--     Nunca quita a ninguno. Si se apunta en otra ruta, su sitio pasa a ser ese, con su hora.
create or replace function public.mesa_archivos_apuntar(archivos jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_cuantos  constant integer := 200;   -- por llamada
  c_clientes constant integer := 50;    -- por archivo
  v_fn constant text := 'mesa_archivos_apuntar';
  v_l jsonb := mesa_archivos_apuntar.archivos;
  v_n integer;
  p jsonb;
  v_sha text;
  v_vale boolean;
  v_ext text;
  v_pesa bigint;
  v_bien integer := 0;
  v_res jsonb[] := '{}';
  v_err jsonb;
begin
  v_err := mesa.puerta(v_fn, null);
  if v_err is not null then return v_err; end if;
  if jsonb_typeof(v_l) is distinct from 'array' or v_l = '[]'::jsonb then
    return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400, 'archivos: una lista con alguno'));
  end if;
  v_n := jsonb_array_length(v_l);
  if v_n > c_cuantos then
    return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, format('como mucho %s archivos por llamada', c_cuantos),
      jsonb_build_object('tope', 'archivos', 'maximo', c_cuantos, 'tiene', v_n)), jsonb_build_object('tope', 'archivos', 'tiene', v_n));
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mesa.archivos', 0));   -- de una en una: dos aparatos con las mismas fotos no se cruzan
  for p in select e from jsonb_array_elements(v_l) with ordinality x(e, i) order by i loop
    -- La forma, por pasos: cada uno se fía del anterior (la huella ya es una huella cuando entra en la ruta; `clientes` ya es una lista).
    v_sha := case when jsonb_typeof(p) = 'object' and p ->> 'sha256' ~ '^[0-9a-f]{64}$' then p ->> 'sha256' end;
    v_vale := coalesce(v_sha is not null and jsonb_typeof(p -> 'tam') = 'number' and p ->> 'tam' ~ '^[1-9][0-9]{0,14}$'
      and jsonb_typeof(p -> 'ruta') = 'string' and jsonb_typeof(p -> 'clientes') = 'array', false);
    if v_vale then
      v_vale := coalesce(case p ->> 'almacen'
        when 'originales' then p ->> 'ruta' ~ ('^' || v_sha || '\.(jpg|png|webp)$')
        when 'mesa' then p ->> 'ruta' ~ ('^[a-z][a-z0-9_]{0,39}/' || v_sha || '\.(jpg|png|webp|heic|heif|pdf)$') end, false)
        and jsonb_array_length(p -> 'clientes') <= c_clientes
        and not exists (select 1 from jsonb_array_elements(p -> 'clientes') c
                         where jsonb_typeof(c) <> 'string' or char_length(c #>> '{}') not between 1 and 80 or c #>> '{}' ~ '[[:cntrl:]]');
    end if;
    if not v_vale then
      v_res := v_res || jsonb_build_object('sha256', v_sha, 'ok', false, 'codigo', 'forma', 'mensaje',
        'mal formado: {sha256, tam, almacen («originales» o «mesa»), ruta con esa misma huella, clientes: [ids]}');
      continue;
    end if;
    v_pesa := mesa.archivo_pesa(p ->> 'almacen', p ->> 'ruta');
    if v_pesa is null then
      v_res := v_res || jsonb_build_object('sha256', v_sha, 'ok', false, 'codigo', 'no_esta', 'mensaje', 'no está en la nube');
      continue;
    end if;
    if v_pesa <> (p ->> 'tam')::bigint then
      v_res := v_res || jsonb_build_object('sha256', v_sha, 'ok', false, 'codigo', 'peso', 'mensaje', 'en la nube no pesa lo mismo', 'arriba', v_pesa);
      continue;
    end if;
    v_ext := substring(p ->> 'ruta' from '[a-z]+$');
    insert into mesa.archivos as a (sha256, tam, tipo, almacen, ruta)
    values (v_sha, v_pesa, case v_ext when 'jpg' then 'image/jpeg' when 'pdf' then 'application/pdf' else 'image/' || v_ext end, p ->> 'almacen', p ->> 'ruta')
    on conflict (sha256) do update set tam = excluded.tam, tipo = excluded.tipo, almacen = excluded.almacen, ruta = excluded.ruta,
      llego = case when a.almacen = excluded.almacen and a.ruta = excluded.ruta and a.borrado is null then a.llego else excluded.llego end, borrado = null;
    insert into mesa.archivos_clientes (sha256, cliente)
    select distinct v_sha, c from jsonb_array_elements_text(p -> 'clientes') c
    on conflict do nothing;
    v_bien := v_bien + 1;
    v_res := v_res || jsonb_build_object('sha256', v_sha, 'ok', true);
  end loop;
  return jsonb_build_object('ok', true, 'archivos', to_jsonb(v_res), 'apuntados', v_bien, 'fallan', v_n - v_bien, 'hora', now(), 'epoca', mesa.epoca());
end $$;

-- Cómo están unos archivos, por la huella de su original (como mucho 1.000). Solo salen los apuntados: del que falta no se sabe (lo que
-- ya estaba en `mesa` antes de este esquema no tiene fila hasta que la Mesa lo apunte).
-- `{sha256, tam, tipo, almacen, ruta, llego, borrado, clientes: [ids], arriba, copiado, copia_mal}`:
--   · `arriba`: sigue ahora mismo en su almacén y pesa lo mismo.
--   · `copiado`: cuándo entró en la copia, solo si lo que se bajó tenía esta huella y este peso; si no, nulo.
--   · `copia_mal`: se bajó para la copia y no era este archivo (otra huella u otro peso).
-- Soltar un original de un aparato pide las dos cosas: `arriba` y `copiado`.
create or replace function public.mesa_archivos_ver(huellas text[]) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c_cuantas constant integer := 1000;
  v_fn constant text := 'mesa_archivos_ver';
  v_h text[] := mesa_archivos_ver.huellas;
  v_n integer := coalesce(cardinality(v_h), 0);
  v_err jsonb;
begin
  v_err := mesa.puerta(v_fn, null);
  if v_err is not null then return v_err; end if;
  if v_n = 0 then return mesa.rechazar(v_fn, null, mesa.rechazo('forma', 400, 'huellas: una lista con alguna')); end if;
  if v_n > c_cuantas then
    return mesa.rechazar(v_fn, null, mesa.rechazo('tope', 413, format('como mucho %s huellas por llamada', c_cuantas),
      jsonb_build_object('tope', 'huellas', 'maximo', c_cuantas, 'tiene', v_n)), jsonb_build_object('tope', 'huellas', 'tiene', v_n));
  end if;
  return jsonb_build_object('ok', true, 'hora', now(), 'epoca', mesa.epoca(), 'archivos', coalesce((
    select jsonb_agg(jsonb_build_object('sha256', a.sha256, 'tam', a.tam, 'tipo', a.tipo, 'almacen', a.almacen, 'ruta', a.ruta, 'llego', a.llego, 'borrado', a.borrado,
        'clientes', coalesce((select jsonb_agg(c.cliente order by c.cliente) from mesa.archivos_clientes c where c.sha256 = a.sha256), '[]'::jsonb),
        'arriba', coalesce(mesa.archivo_pesa(a.almacen, a.ruta) = a.tam, false),
        'copiado', case when e.sha256 = a.sha256 and e.tam = a.tam then e.copiado end,
        'copia_mal', coalesce(e.sha256 <> a.sha256 or e.tam <> a.tam, false)) order by a.sha256)
      from mesa.archivos a left join mesa.espejo e on e.almacen = a.almacen and e.ruta = a.ruta
     where a.sha256 = any (v_h)), '[]'::jsonb));
end $$;

revoke all on function public.mesa_archivos_apuntar(jsonb), public.mesa_archivos_ver(text[]) from public, anon, service_role;
grant execute on function public.mesa_archivos_apuntar(jsonb), public.mesa_archivos_ver(text[]) to authenticated;

-- Lo que acaba de entrar en la copia de fuera (esquema 17, lote 10 de «varios aparatos», D-1084). La llama solo la máquina de la copia,
-- con su rol (`copia_nube`), después de bajar cada archivo, guardarlo, volver a leerlo de la caja y ver que es el mismo. Cada uno:
-- `{almacen, ruta, tam, sha256, visto}`, con la huella calculada al bajarlo y `visto`, la hora del archivo (`updated_at`) cuando se
-- listó. No se fía: el archivo tiene que seguir en su almacén, pesar eso y ser el que se vio; en `originales` y en `mesa`, donde el
-- nombre es la huella de los bytes, tiene que ser la suya. Solo los cuatro almacenes que se copian (D-1082).
--   · Uno que no vale no tira a los demás: salen en `no`, con su `codigo`: `forma`, `no_esta`, `peso`, `cambio` (se cambió mientras se
--     copiaba: se copia otra vez en la siguiente) o `huella` (el archivo de la nube no es el que dice su nombre).
--   · `copiado` es siempre de después de `visto`: así, un archivo cambiado más tarde vuelve a salir como pendiente.
create or replace function mesa.copia_espejo(p_archivos jsonb) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  c_cuantos constant integer := 500;   -- por llamada
  p jsonb;
  v_sha text;
  v_visto timestamptz;
  v_hora timestamptz;
  v_hay boolean;
  v_pesa bigint;
  v_codigo text;
  v_bien integer := 0;
  v_no jsonb[] := '{}';
begin
  if jsonb_typeof(p_archivos) is distinct from 'array' or p_archivos = '[]'::jsonb then return mesa.rechazo('forma', 400, 'archivos: una lista con alguno'); end if;
  if jsonb_array_length(p_archivos) > c_cuantos then return mesa.rechazo('tope', 413, format('como mucho %s archivos por llamada', c_cuantos)); end if;
  for p in select e from jsonb_array_elements(p_archivos) e loop
    v_codigo := null; v_visto := null; v_hora := null; v_hay := false; v_pesa := null;
    v_sha := case when jsonb_typeof(p) = 'object' and p ->> 'sha256' ~ '^[0-9a-f]{64}$' then p ->> 'sha256' end;
    if not coalesce(v_sha is not null and p ->> 'almacen' in ('originales', 'mesa', 'facturas', 'finanzas')
        and jsonb_typeof(p -> 'ruta') = 'string' and char_length(p ->> 'ruta') between 1 and 1024
        and jsonb_typeof(p -> 'tam') = 'number' and p ->> 'tam' ~ '^[0-9]{1,15}$'
        and jsonb_typeof(p -> 'visto') = 'string' and p ->> 'visto' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?([+-]\d{2}:\d{2}|Z)$', false) then
      v_codigo := 'forma';
    else
      begin
        v_visto := (p ->> 'visto')::timestamptz;
      exception when others then
        v_codigo := 'forma';   -- una fecha que no existe no tira a las demás
      end;
    end if;
    if v_codigo is null then
      select true, o.updated_at into v_hay, v_hora from storage.objects o where o.bucket_id = p ->> 'almacen' and o.name = p ->> 'ruta';
      v_pesa := mesa.archivo_pesa(p ->> 'almacen', p ->> 'ruta');
      v_codigo := case
        when v_hay is not true or v_pesa is null then 'no_esta'
        when v_hora is distinct from v_visto then 'cambio'
        when v_pesa <> (p ->> 'tam')::bigint then 'peso'
        when p ->> 'almacen' in ('originales', 'mesa') and p ->> 'ruta' !~ ('(^|/)' || v_sha || '\.[a-z]+$') then 'huella' end;
    end if;
    if v_codigo is not null then
      v_no := v_no || jsonb_build_object('almacen', p ->> 'almacen', 'ruta', p ->> 'ruta', 'codigo', v_codigo);
      continue;
    end if;
    insert into mesa.espejo as e (almacen, ruta, tam, sha256, copiado) values (p ->> 'almacen', p ->> 'ruta', v_pesa, v_sha, clock_timestamp())
      on conflict (almacen, ruta) do update set tam = excluded.tam, sha256 = excluded.sha256, copiado = excluded.copiado;
    v_bien := v_bien + 1;
  end loop;
  return jsonb_build_object('ok', true, 'apuntados', v_bien, 'no', to_jsonb(v_no));
end $$;
revoke all on function mesa.copia_espejo(jsonb) from public, anon, authenticated, service_role;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'copia_nube') then
    grant execute on function mesa.copia_espejo(jsonb) to copia_nube;
  end if;
end $$;

-- ───────────────────────── Quién oye el timbre ─────────────────────────
-- El canal privado `mesa` del tiempo real (D-1053): solo Kevin, con su sesión abierta y el código de su app, lo oye; y nadie lo toca
-- desde fuera, ni él: solo la base (`mesa.timbre`). Las dos restrictivas lo cierran a cualquier otra política que venga, también de
-- otra app del mismo proyecto, y no cambian nada en los demás canales. Son dos porque quien no tiene sesión no puede ni llamar a
-- `es_dueno()`: nombrarla en la suya le cerraría todos los canales. Supabase mira esto al entrar en el canal y cada vez que se le
-- da un pase nuevo: una sesión cerrada puede seguir oyendo números hasta que caduque su pase (una hora como mucho).
-- Un proyecto recién creado puede no tener aún esa tabla (la pone Supabase): la Mesa entra igual, sin timbre, y queda apuntado.
do $$ begin
  if to_regclass('realtime.messages') is null or to_regprocedure('realtime.topic()') is null then
    if not exists (select 1 from mesa.actividad a where a.tipo = 'timbre_fallo' and a.hora > now() - interval '1 day') then
      perform mesa.apuntar('timbre_fallo', null, jsonb_build_object('error', 'sin tiempo real al aplicar mesa.sql: aplícalo otra vez cuando esté'));
    end if;
    return;
  end if;
  drop policy if exists mesa_timbre_oir on realtime.messages;
  create policy mesa_timbre_oir on realtime.messages for select to authenticated
    using (extension = 'broadcast' and (select realtime.topic()) = 'mesa' and (select public.es_dueno()));
  drop policy if exists mesa_timbre_solo_dueno on realtime.messages;
  create policy mesa_timbre_solo_dueno on realtime.messages as restrictive for all to authenticated
    using ((topic is distinct from 'mesa' and (select realtime.topic()) is distinct from 'mesa') or (select public.es_dueno()));
  drop policy if exists mesa_timbre_cerrado on realtime.messages;
  create policy mesa_timbre_cerrado on realtime.messages as restrictive for all to public
    using ((topic is distinct from 'mesa' and (select realtime.topic()) is distinct from 'mesa') or current_user = 'authenticated')
    with check (topic is distinct from 'mesa' and (select realtime.topic()) is distinct from 'mesa');
end $$;

-- La versión de este archivo, ya aplicado entero (el bloque del principio no deja aplicar uno más viejo).
update mesa.ajustes set esquema = current_setting('mesa.esquema_archivo')::integer
 where id and esquema < current_setting('mesa.esquema_archivo')::integer;
