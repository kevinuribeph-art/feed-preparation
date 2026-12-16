-- Portal de clientes · esquema del servidor (Supabase, Postgres 15+). Lote 1.
-- Se puede aplicar varias veces: crea lo que falta y rehace restricciones, funciones, disparadores y permisos.
-- Lo aplica `node tools/web.mjs esquema <pruebas|real>` (o se pega en el editor SQL del proyecto).
--
-- Reglas (plan.md, lecciones 81, 86, 88, 89, 118, 136, y la revisión del lote 1):
--   · El cliente solo ve filas de los clientes de los que es miembro, y de una publicación solo si es visible; Kevin
--     (tabla `duenos`) lo ve todo.
--   · Kevin además necesita, con el interruptor `exigir_codigo` encendido, un código de su app de los últimos 30 días en la
--     sesión (`aal2`, D-262). Los clientes no: siguen entrando con su código por correo.
--   · Y su sesión abierta en `auth.sessions` (D-298): una sesión cerrada se corta al momento, aunque su pase aún no haya caducado.
--   · El cliente solo escribe aprobaciones y comentarios, en su nombre, con la hora del servidor y con tope por minuto.
--   · Una cuenta que solo mira (`miembros.observa`, D-266) ve lo mismo que el cliente y no escribe nada: ni aprueba, ni pide
--     cambios, ni comenta. Su fila llega sola a cada cliente nuevo.
--   · Aprobaciones y comentarios solo se añaden; nadie los borra, salvo al borrar un cliente entero.
--   · Lo que el cliente ve de su acuerdo (D-297: servicio, cada cuánto paga, cuánto y qué meses cubre) y su enlace de métricas
--     («Ver más en Zernio», D-294) van en `clientes`; las entregas de un cliente de solo contenido, en `entregas`; una reunión,
--     en `sesiones` (`clase`). Todo eso lo escribe solo Kevin. La fecha de renegociar un acuerdo nunca sale de la Mesa.
--   · Un esporádico (`servicio = 'sesiones'`, D-378) ve sus sesiones con lo que tiene el ojo abierto (`sesiones.contenido`),
--     sus tareas y notas visibles (`tareas_notas`) y comenta cada sesión (`comentarios_sesion`), con las mismas reglas.
--   · Los archivos no se abren desde fuera: los firma la función `firmar` (servidor/funciones/firmar.ts) con caducidad fija
--     y solo si los usa algo que ese cliente puede ver.
--   · El vídeo de un reel (D-595 a D-597) vive en el almacén `videos`, con su registro (`videos`, solo de Kevin) y su referencia en
--     la publicación (`publicaciones.video`); lo borra solo el servidor (función `videos`), con su regla: el mes actual y uno atrás.
--   · Los errores para el cliente son códigos HTTP claros (PTxxx) y no distinguen lo ajeno de lo que no existe.

-- ───────────────────────── Tablas ─────────────────────────

create table if not exists public.duenos (
  user_id uuid primary key references auth.users on delete cascade
);

create table if not exists public.clientes (
  id              text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  nombre          text not null check (char_length(btrim(nombre)) between 1 and 80),
  handle          text check (handle is null or char_length(handle) <= 40),
  foto            text check (foto is null or foto ~ '^[a-z0-9-]+/[a-z0-9._-]+$'),
  cuota_cent      integer check (cuota_cent is null or cuota_cent between 0 and 10000000),
  proxima_emision date,
  creado          timestamptz not null default now()
);
-- El acuerdo que ve el cliente (D-297) y su enlace de métricas (D-294). `cuota_cent` y `proxima_emision` siguen como estaban.
--   · servicio: 'redes' (calendario de publicaciones) o 'contenido' (solo contenido: entregas);
--   · metricas: «Ver más en Zernio», un enlace https sin espacios;
--   · pago y pago_cent: cada cuánto paga y cuánto en cada pago (céntimos);
--   · cubre_de y cubre_hasta (AAAA-MM, como `meses.mes`): el tramo que cubre el pago de hoy, los dos o ninguno.
-- La fecha de renegociar no tiene columna: se queda en la Mesa.
alter table public.clientes add column if not exists servicio    text not null default 'redes';
alter table public.clientes add column if not exists metricas    text;
alter table public.clientes add column if not exists pago        text;
alter table public.clientes add column if not exists pago_cent   integer;
alter table public.clientes add column if not exists cubre_de    text;
alter table public.clientes add column if not exists cubre_hasta text;
alter table public.clientes drop constraint if exists clientes_servicio_check;
alter table public.clientes add constraint clientes_servicio_check check (servicio in ('redes', 'contenido', 'sesiones'));   -- 'sesiones': un esporádico (D-378)
alter table public.clientes drop constraint if exists clientes_metricas_check;
alter table public.clientes add constraint clientes_metricas_check
  check (metricas is null or (metricas ~ '^https://[^[:space:]]+$' and char_length(metricas) <= 500));
alter table public.clientes drop constraint if exists clientes_pago_check;
alter table public.clientes add constraint clientes_pago_check
  check (pago is null or pago in ('mensual', 'trimestral', 'semestral', 'anual', 'unico'));
alter table public.clientes drop constraint if exists clientes_pago_cent_check;
alter table public.clientes add constraint clientes_pago_cent_check check (pago_cent is null or pago_cent between 0 and 100000000);
alter table public.clientes drop constraint if exists clientes_cubre_check;
-- (Con `is not null` explícito: con uno solo nulo, la comparación daría NULL y un CHECK que da NULL deja pasar la fila.)
alter table public.clientes add constraint clientes_cubre_check check (
  (cubre_de is null and cubre_hasta is null)
  or (cubre_de is not null and cubre_hasta is not null
      and cubre_de ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and cubre_hasta ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and cubre_hasta >= cubre_de));
-- El acuerdo de hoy de cuándo a cuándo (D-308), además del tramo de hoy de arriba:
--   · acuerdo_de y acuerdo_hasta (AAAA-MM): el ciclo en curso o lo que cubre; sin «hasta», sin fin (solo `acuerdo_hasta` puede ir
--     nulo: con `acuerdo_de` nulo, los dos);
--   · acuerdo_renueva: si un pago por tramos se renueva;
--   · paquete y incluye: el nombre de su paquete y lo que incluye (D-307), hasta 20 cosas.
alter table public.clientes add column if not exists acuerdo_de      text;
alter table public.clientes add column if not exists acuerdo_hasta   text;
alter table public.clientes add column if not exists acuerdo_renueva boolean;
alter table public.clientes add column if not exists paquete         text;
alter table public.clientes add column if not exists incluye         text[];
alter table public.clientes drop constraint if exists clientes_acuerdo_check;
alter table public.clientes add constraint clientes_acuerdo_check check (
  (acuerdo_de is null and acuerdo_hasta is null)
  or (acuerdo_de is not null and acuerdo_de ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
      and (acuerdo_hasta is null or (acuerdo_hasta ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and acuerdo_hasta >= acuerdo_de))));
alter table public.clientes drop constraint if exists clientes_paquete_check;
alter table public.clientes add constraint clientes_paquete_check check (paquete is null or char_length(paquete) between 1 and 60);
alter table public.clientes drop constraint if exists clientes_incluye_check;
alter table public.clientes add constraint clientes_incluye_check check (incluye is null
  or (cardinality(incluye) <= 20 and array_position(incluye, null) is null and char_length(array_to_string(incluye, '')) <= 1600));
-- «Tu plan» (D-376): lo que cuesta al mes sin IVA y su IVA (solo un acuerdo con el IVA separado, D-374), lo que no incluye y sus
-- condiciones (D-375). Sin ellas, el portal pinta lo de antes.
alter table public.clientes add column if not exists plan_mes_cent integer;
alter table public.clientes add column if not exists iva           smallint;
alter table public.clientes add column if not exists no_incluye    text[];
alter table public.clientes add column if not exists condiciones   text[];
alter table public.clientes drop constraint if exists clientes_plan_check;
alter table public.clientes add constraint clientes_plan_check check (
  (plan_mes_cent is null and iva is null)
  or (plan_mes_cent is not null and iva is not null and plan_mes_cent between 0 and 100000000 and iva in (0, 21)));
alter table public.clientes drop constraint if exists clientes_no_incluye_check;
alter table public.clientes add constraint clientes_no_incluye_check check (no_incluye is null
  or (cardinality(no_incluye) <= 20 and array_position(no_incluye, null) is null and char_length(array_to_string(no_incluye, '')) <= 1600));
alter table public.clientes drop constraint if exists clientes_condiciones_check;
alter table public.clientes add constraint clientes_condiciones_check check (condiciones is null
  or (cardinality(condiciones) <= 20 and array_position(condiciones, null) is null and char_length(array_to_string(condiciones, '')) <= 3200));

-- Un id de cliente borrado no se vuelve a usar: sus archivos podían seguir en el almacén.
create table if not exists public.clientes_borrados (
  id      text primary key,
  borrado timestamptz not null default now()
);

create table if not exists public.miembros (
  user_id    uuid not null references auth.users on delete cascade,
  cliente_id text not null references public.clientes on delete cascade,
  nombre     text not null check (char_length(btrim(nombre)) between 1 and 60),
  primary key (user_id, cliente_id)
);
-- Solo mirar (D-266): ve ese cliente como lo ve él, sin decidir ni comentar. Se da de alta con `tools/web.mjs observador`.
alter table public.miembros add column if not exists observa boolean not null default false;

create table if not exists public.publicaciones (
  cliente_id text not null references public.clientes on delete cascade,
  pid        text not null check (pid ~ '^[0-9a-f]{16}$'),
  mes        text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  orden      integer not null check (orden between 0 and 999),
  tipo       text not null check (tipo in ('foto', 'carrusel', 'reel', 'collab_reel', 'trial_reel')),
  nombre     text not null check (char_length(btrim(nombre)) between 1 and 80),
  fecha      timestamptz,
  sin_hora   boolean not null default false,
  caption    text not null default '' check (char_length(caption) <= 2200),
  imagenes   jsonb not null default '[]' check (jsonb_typeof(imagenes) = 'array' and jsonb_array_length(imagenes) <= 20),
  estado     text not null check (estado in ('preparando', 'por_aprobar', 'aprobada', 'cambios', 'programada', 'publicada')),
  version    text not null check (version ~ '^[0-9a-f]{64}$'),
  visible    boolean not null default true,
  enviada    timestamptz not null default now(),
  primary key (cliente_id, pid)
);
-- La marca de lo leído por Kevin vive en `lecturas` (un upsert con ella en la publicación no podía leer su propia columna).
alter table public.publicaciones drop column if exists vistas_hasta;
create index if not exists publicaciones_mes on public.publicaciones (cliente_id, mes);
-- El vídeo de un reel (D-596): la referencia a su archivo del almacén `videos` (abajo, «Archivos privados»): la ruta, el peso en
-- bytes, el tipo y, si la Mesa supo leerlos, la duración en segundos, el ancho y el alto. Lo pone Kevin al enviar; el cliente lo
-- ve por `firmar` si la fila es visible (en una collab, las dos filas nombran el mismo archivo). Nulo en lo enviado antes y en lo
-- que mande una Mesa anterior (no lo conoce: un envío suyo no lo toca). Lo vacía el servidor al borrar su archivo (D-597).
-- Cada comprobación, dentro de un `case`: así un valor de otro tipo es un CHECK que no se cumple, nunca un error de conversión.
alter table public.publicaciones add column if not exists video jsonb;
alter table public.publicaciones drop constraint if exists publicaciones_video_check;
alter table public.publicaciones add constraint publicaciones_video_check check (video is null or case
  when jsonb_typeof(video) <> 'object' then false
  when (video - array['ruta', 'peso', 'tipo', 'duracion', 'ancho', 'alto']) <> '{}'::jsonb then false
  when coalesce(jsonb_typeof(video -> 'ruta'), '') <> 'string'
    or (video ->> 'ruta') !~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$' then false
  when coalesce(jsonb_typeof(video -> 'tipo'), '') <> 'string' or (video ->> 'tipo') not in ('video/mp4', 'video/quicktime') then false
  when coalesce(jsonb_typeof(video -> 'peso'), '') <> 'number' then false
  when (video ->> 'peso')::numeric not between 1 and 524288000 or (video ->> 'peso')::numeric <> trunc((video ->> 'peso')::numeric) then false
  when coalesce(jsonb_typeof(video -> 'duracion'), 'null') not in ('null', 'number') then false
  when jsonb_typeof(video -> 'duracion') = 'number' and (video ->> 'duracion')::numeric not between 0.01 and 7200 then false
  when coalesce(jsonb_typeof(video -> 'ancho'), 'null') not in ('null', 'number')
    or coalesce(jsonb_typeof(video -> 'alto'), 'null') not in ('null', 'number') then false
  when jsonb_typeof(video -> 'ancho') = 'number' and ((video ->> 'ancho')::numeric not between 1 and 16384
    or (video ->> 'ancho')::numeric <> trunc((video ->> 'ancho')::numeric)) then false
  when jsonb_typeof(video -> 'alto') = 'number' and ((video ->> 'alto')::numeric not between 1 and 16384
    or (video ->> 'alto')::numeric <> trunc((video ->> 'alto')::numeric)) then false
  else true end);

create table if not exists public.sesiones (
  cliente_id text not null references public.clientes on delete cascade,
  id         text not null check (char_length(id) between 1 and 60),
  mes        text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  nombre     text not null check (char_length(btrim(nombre)) between 1 and 80),
  inicio     timestamptz not null,
  fin        timestamptz check (fin is null or fin >= inicio),
  sin_hora   boolean not null default false,
  primary key (cliente_id, id)
);
alter table public.sesiones add column if not exists sin_hora boolean not null default false;
-- Una reunión con el cliente (D-297) va con las sesiones: `clase` las distingue.
alter table public.sesiones add column if not exists clase text not null default 'sesion';
alter table public.sesiones drop constraint if exists sesiones_clase_check;
alter table public.sesiones add constraint sesiones_clase_check check (clase in ('sesion', 'reunion'));
-- Lo que ve un esporádico de su sesión (D-378): los apartados con el ojo abierto y algo dentro, ya filtrados en la Mesa
-- (`contenido`, una lista), y las rutas de sus fotos, que `firmar` firma (`fotos`). En los demás clientes, nulos.
alter table public.sesiones add column if not exists contenido jsonb;
alter table public.sesiones add column if not exists fotos text[];
alter table public.sesiones drop constraint if exists sesiones_contenido_check;
alter table public.sesiones add constraint sesiones_contenido_check
  check (contenido is null or (jsonb_typeof(contenido) = 'array' and pg_column_size(contenido) <= 200000));
alter table public.sesiones drop constraint if exists sesiones_fotos_check;
alter table public.sesiones add constraint sesiones_fotos_check check (fotos is null or cardinality(fotos) <= 200);
-- Su tipo (D-429): foto, vídeo, foto y vídeo, libre o, una reunión, «reunion», para que el portal diga lo mismo que la
-- «Vista cliente» («Sesión de vídeo · 10:00 – 14:00»). Nulo en lo enviado antes y en lo que mande una Mesa anterior (que no lo
-- conoce: un envío suyo no lo toca): el portal dice entonces «Sesión» o «Reunión», como hasta ahora. Una reunión la marca
-- `clase`, no esto (sin comprobar uno contra otro: una Mesa anterior cambia `clase` y deja `tipo`). La hora de fin viaja en
-- `fin` (D-429); un fin a las 23:59 de Madrid es un día sin hora, como lo mandaba la Mesa hasta la 4.72.
alter table public.sesiones add column if not exists tipo text;
alter table public.sesiones drop constraint if exists sesiones_tipo_check;
alter table public.sesiones add constraint sesiones_tipo_check check (tipo is null or tipo in ('foto', 'video', 'fotovideo', 'libre', 'reunion'));

-- Las tareas y notas de un esporádico que tienen el ojo abierto (D-378): solo texto; las escribe Kevin, el cliente las lee.
create table if not exists public.tareas_notas (
  cliente_id text not null references public.clientes on delete cascade,
  id         text not null check (char_length(id) between 1 and 60),
  tipo       text not null check (tipo in ('tarea', 'nota')),
  texto      text not null check (char_length(texto) between 1 and 4000),
  fecha      date,
  hecha      boolean not null default false,
  orden      integer not null default 0,
  primary key (cliente_id, id)
);
-- Una tarea de varios días (D-593): su último día. Solo una tarea con su día, y siempre después de él (un fin igual al día de
-- inicio no es un fin: la Mesa no lo guarda). Nulo en lo enviado antes y en lo que mande una Mesa anterior (que no lo conoce: un
-- envío suyo no lo toca); el portal dice entonces solo su día, como hasta ahora.
alter table public.tareas_notas add column if not exists fin date;
alter table public.tareas_notas drop constraint if exists tareas_notas_fin_check;
alter table public.tareas_notas add constraint tareas_notas_fin_check check (fin is null or (tipo = 'tarea' and fecha is not null and fin > fecha));

create table if not exists public.meses (
  cliente_id text not null references public.clientes on delete cascade,
  mes        text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  porque     jsonb check (porque is null or jsonb_typeof(porque) = 'object'),
  resumen    jsonb check (resumen is null or jsonb_typeof(resumen) = 'object'),
  primary key (cliente_id, mes)
);

create table if not exists public.pagos (
  cliente_id   text not null references public.clientes on delete cascade,
  id           text not null check (char_length(id) between 1 and 80),
  periodo      text check (periodo is null or periodo ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  concepto     text check (concepto is null or char_length(concepto) <= 120),
  importe_cent integer not null check (importe_cent between 0 and 100000000),
  factura      text check (factura is null or char_length(factura) <= 40),
  emitida      date,
  vence        date,
  cobrada      date,
  pdf          text check (pdf is null or pdf ~ '^[a-z0-9-]+/[a-z0-9._-]+\.pdf$'),
  primary key (cliente_id, id)
);
-- Una factura de varios meses (D-297): `periodo` es el primero y `hasta`, el último.
alter table public.pagos add column if not exists hasta text;
alter table public.pagos drop constraint if exists pagos_hasta_check;
alter table public.pagos add constraint pagos_hasta_check
  check (hasta is null or (hasta ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and periodo is not null and hasta >= periodo));

-- Las entregas de un cliente de solo contenido (D-297): qué, cuánto y para cuándo (`fecha`, la fecha límite); el enlace, solo
-- cuando ya está entregada. Las escribe Kevin; el cliente las ve.
create table if not exists public.entregas (
  cliente_id text not null references public.clientes on delete cascade,
  id         text not null,
  fecha      date not null,
  que        text not null,
  cuanto     text,
  enlace     text,
  entregada  date,
  primary key (cliente_id, id)
);
alter table public.entregas drop constraint if exists entregas_id_check;
alter table public.entregas add constraint entregas_id_check check (char_length(id) between 1 and 60 and id ~ '^[A-Za-z0-9_.-]+$');
alter table public.entregas drop constraint if exists entregas_que_check;
alter table public.entregas add constraint entregas_que_check check (char_length(que) between 1 and 200 and que ~ '[^[:space:]]');
alter table public.entregas drop constraint if exists entregas_cuanto_check;
alter table public.entregas add constraint entregas_cuanto_check check (cuanto is null or char_length(cuanto) <= 120);
alter table public.entregas drop constraint if exists entregas_enlace_check;
alter table public.entregas add constraint entregas_enlace_check
  check (enlace is null or (enlace ~ '^https://[^[:space:]]+$' and char_length(enlace) <= 1000));
alter table public.entregas drop constraint if exists entregas_entregada_check;
alter table public.entregas add constraint entregas_entregada_check check (enlace is null or entregada is not null);

-- Los vídeos de los reels (D-596): un registro por archivo del almacén `videos`, solo de Kevin. La Mesa lo escribe al acabar cada
-- subida (desde qué cliente se subió, de qué publicación de la Mesa, su mes y su peso) y lo marca `quitado` al cambiar o quitar el
-- vídeo; nunca borra un archivo. Los borra el servidor (función `videos`, D-597): los de un mes de dos meses atrás o antes, los
-- quitados hace más de dos días que ya no nombra ninguna fila de `publicaciones` y los archivos sin registro de más de dos días; al
-- borrar uno lo apunta en `borrado`. Las horas las pone el servidor (`video_registro`); `borrado`, solo el servidor.
create table if not exists public.videos (
  ruta       text primary key,
  cliente_id text not null,
  pub        text not null,
  mes        text not null,
  peso       bigint,
  subido     timestamptz not null default now(),
  quitado    timestamptz,
  borrado    timestamptz
);
alter table public.videos drop constraint if exists videos_ruta_check;
alter table public.videos add constraint videos_ruta_check
  check (ruta ~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$' and split_part(ruta, '/', 1) = cliente_id);
alter table public.videos drop constraint if exists videos_cliente_check;
alter table public.videos add constraint videos_cliente_check check (cliente_id ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.videos drop constraint if exists videos_pub_check;
alter table public.videos add constraint videos_pub_check check (char_length(pub) between 1 and 120 and pub !~ '[[:cntrl:]]');
alter table public.videos drop constraint if exists videos_mes_check;
alter table public.videos add constraint videos_mes_check check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
alter table public.videos drop constraint if exists videos_peso_check;
alter table public.videos add constraint videos_peso_check check (peso is null or peso between 1 and 524288000);
create index if not exists videos_vivos on public.videos (mes) where borrado is null;

create table if not exists public.aprobaciones (
  id           uuid primary key default gen_random_uuid(),
  cliente_id   text not null,
  pid          text not null,
  version      text not null check (version ~ '^[0-9a-f]{64}$'),
  decision     text not null check (decision in ('aprobada', 'cambios', 'retirada')),
  motivo       text check (motivo is null or char_length(motivo) <= 2000),
  diapositiva  smallint check (diapositiva is null or diapositiva between 1 and 20),
  autor        uuid references auth.users on delete set null default auth.uid(),
  autor_nombre text not null default '',
  hora         timestamptz not null default now(),
  check (decision <> 'cambios' or char_length(btrim(coalesce(motivo, ''))) between 1 and 2000)
);
create index if not exists aprobaciones_hora on public.aprobaciones (cliente_id, hora);

create table if not exists public.comentarios (
  id           uuid primary key default gen_random_uuid(),
  cliente_id   text not null,
  pid          text not null,
  version      text not null check (version ~ '^[0-9a-f]{64}$'),
  diapositiva  smallint check (diapositiva is null or diapositiva between 1 and 20),
  texto        text not null,
  autor        uuid references auth.users on delete set null default auth.uid(),
  autor_nombre text not null default '',
  de_kevin     boolean not null default false,
  hora         timestamptz not null default now(),
  resuelto     timestamptz
);
create index if not exists comentarios_hora on public.comentarios (cliente_id, hora);
create index if not exists comentarios_pid on public.comentarios (cliente_id, pid, hora);
create index if not exists comentarios_autor on public.comentarios (autor, hora);
create index if not exists aprobaciones_autor on public.aprobaciones (autor, hora);

-- Restricciones con nombre, rehechas en cada aplicación (revisión del lote 1):
--   · el texto de un comentario, de 1 a 2.000 caracteres contados enteros (antes se contaba sin espacios: entraban 300.000);
--   · borrar una publicación no se lleva sus aprobaciones ni sus comentarios (una que deja de verse queda `visible=false`);
--     borrar un cliente sí se lleva todo lo suyo.
alter table public.comentarios drop constraint if exists comentarios_texto_check;
alter table public.comentarios add constraint comentarios_texto_check check (char_length(texto) between 1 and 2000 and char_length(btrim(texto)) >= 1);
alter table public.aprobaciones drop constraint if exists aprobaciones_cliente_id_pid_fkey;
alter table public.aprobaciones add constraint aprobaciones_cliente_id_pid_fkey foreign key (cliente_id, pid) references public.publicaciones (cliente_id, pid);
alter table public.aprobaciones drop constraint if exists aprobaciones_cliente_fkey;
alter table public.aprobaciones add constraint aprobaciones_cliente_fkey foreign key (cliente_id) references public.clientes on delete cascade;
alter table public.comentarios drop constraint if exists comentarios_cliente_id_pid_fkey;
alter table public.comentarios add constraint comentarios_cliente_id_pid_fkey foreign key (cliente_id, pid) references public.publicaciones (cliente_id, pid);
alter table public.comentarios drop constraint if exists comentarios_cliente_fkey;
alter table public.comentarios add constraint comentarios_cliente_fkey foreign key (cliente_id) references public.clientes on delete cascade;

-- Los comentarios de una sesión de un esporádico (D-378), como los de una publicación: solo se añaden, con su autor y la
-- hora del servidor (`firmar`), y solo de una sesión que el cliente ve (está en `sesiones`). Ocultar una sesión no los borra.
create table if not exists public.comentarios_sesion (
  id           uuid primary key default gen_random_uuid(),
  cliente_id   text not null references public.clientes on delete cascade,
  sesion       text not null check (char_length(sesion) between 1 and 60),
  texto        text not null,
  autor        uuid references auth.users on delete set null default auth.uid(),
  autor_nombre text not null default '',
  de_kevin     boolean not null default false,
  hora         timestamptz not null default now(),
  resuelto     timestamptz
);
create index if not exists comentarios_sesion_hora on public.comentarios_sesion (cliente_id, hora);
create index if not exists comentarios_sesion_ses on public.comentarios_sesion (cliente_id, sesion, hora);
create index if not exists comentarios_sesion_autor on public.comentarios_sesion (autor, hora);
alter table public.comentarios_sesion drop constraint if exists comentarios_sesion_texto_check;
alter table public.comentarios_sesion add constraint comentarios_sesion_texto_check check (char_length(texto) between 1 and 2000 and char_length(btrim(texto)) >= 1);

create table if not exists public.lecturas (
  user_id     uuid not null references auth.users on delete cascade default auth.uid(),
  cliente_id  text not null references public.clientes on delete cascade,
  visto_hasta timestamptz not null,
  primary key (user_id, cliente_id)
);

-- ───────────────────────── Quién es quién ─────────────────────────
-- security definer: leen `duenos` y `miembros` sin que sus propias políticas entren en bucle.

-- La entrada de Kevin (D-262): además de ser la cuenta dueña, un código de su app (TOTP, `aal2`) de hace menos de 30 días
-- en la sesión, si el interruptor `exigir_codigo` está encendido. El interruptor solo lo cambia `tools/web.mjs codigo` (con la
-- clave secreta): nadie con sesión lo lee ni lo escribe. Al aplicar este archivo se crea apagado y nunca se toca después.
create table if not exists public.ajustes_entrada (
  id            boolean primary key default true check (id),
  exigir_codigo boolean not null default false,
  cambiado      timestamptz not null default now()
);
insert into public.ajustes_entrada (id) values (true) on conflict (id) do nothing;

-- La cuenta dueña (lo que hasta D-262 era `es_dueno()`): sin mirar el código.
create or replace function public.dueno_cuenta() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.duenos d where d.user_id = (select auth.uid()));
$$;

-- La hora del último código de la app en la sesión (null si no hay): el `amr` del token, que pone Supabase y renovar no
-- cambia; un código nuevo en la misma sesión la pone al día. Cuenta la hora del servidor, nunca la del aparato.
create or replace function public.hora_codigo() returns timestamptz
  language sql stable set search_path = '' as $$
  select case when coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
               and jsonb_typeof((select auth.jwt()) -> 'amr') = 'array' then
    (select to_timestamp(max((e ->> 'timestamp')::bigint))
       from jsonb_array_elements((select auth.jwt()) -> 'amr') e
      where jsonb_typeof(e) = 'object' and e ->> 'method' = 'totp' and (e ->> 'timestamp') ~ '^[0-9]{1,12}$')
  end;
$$;

create or replace function public.codigo_reciente() returns boolean
  language sql stable set search_path = '' as $$
  select coalesce(public.hora_codigo() > now() - interval '30 days', false);
$$;

-- La sesión del pase sigue abierta (D-298): su `session_id` está aún en `auth.sessions`, es de quien llama y no ha caducado.
-- Un pase vale hasta una hora aunque su sesión ya no exista; sin esto, tras «No lo reconozco», `rescate` o una contraseña nueva,
-- un aparato seguiría entrando hasta que caducara. Un pase sin `session_id` (no lo da Supabase a nadie con sesión) no vale.
create or replace function public.sesion_viva() returns boolean
  language sql stable security definer set search_path = '' as $$
  select case when coalesce((select auth.jwt()) ->> 'session_id', '') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then exists (select 1 from auth.sessions s
                  where s.id = ((select auth.jwt()) ->> 'session_id')::uuid
                    and s.user_id = (select auth.uid())
                    and (s.not_after is null or s.not_after > now()))
    else false end;
$$;

-- Kevin: la cuenta dueña, con su sesión abierta (D-298) y, con el interruptor encendido, un código de los últimos 30 días. Lo
-- piden las políticas del portal, las del almacén `mesa`, las `mesa_*` (después de `dueno_cuenta()`, para decir «falta el
-- código» o «la sesión se cerró») y `zernio`.
create or replace function public.es_dueno() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.dueno_cuenta() and public.sesion_viva()
     and (not coalesce((select a.exigir_codigo from public.ajustes_entrada a where a.id), false) or public.codigo_reciente());
$$;

-- Quién eres para la Mesa (D-262): si eres la cuenta dueña y, solo entonces, si el código vale, hasta cuándo y si se exige.
-- La entrada y `zernio` lo usan para decir «falta el código» en vez de «sin permiso».
create or replace function public.mesa_yo() returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_hora timestamptz;
begin
  if not public.dueno_cuenta() then return jsonb_build_object('ok', true, 'dueno', false); end if;
  v_hora := public.hora_codigo();
  return jsonb_build_object('ok', true, 'dueno', true, 'valido', public.es_dueno(), 'sesion', public.sesion_viva(),
    'exige', coalesce((select a.exigir_codigo from public.ajustes_entrada a where a.id), false),
    'codigo', v_hora is not null and v_hora > now() - interval '30 days',
    'codigo_hasta', case when v_hora is not null then v_hora + interval '30 days' end,
    'ahora', now());
end $$;

-- Quien ve lo de un cliente: un miembro con su sesión abierta (D-699, como Kevin desde D-298): cerrada la sesión («Salir» o
-- `quitar`), un pase copiado deja de valer al momento, no a la hora. Lo piden las políticas, `firmar` (que pregunta con la
-- sesión de quien pide) y los disparadores de lo que escribe un cliente.
create or replace function public.es_miembro(c text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.sesion_viva()
     and exists (select 1 from public.miembros m where m.user_id = (select auth.uid()) and m.cliente_id = c);
$$;

-- Quien decide por un cliente: un miembro que no solo mira (D-266), con su sesión abierta (D-699). Aprobar, pedir cambios y
-- comentar lo piden.
create or replace function public.puede_decidir(c text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.sesion_viva()
     and exists (select 1 from public.miembros m where m.user_id = (select auth.uid()) and m.cliente_id = c and not m.observa);
$$;

-- Una publicación que el cliente puede ver: suya y visible (Kevin, todas).
create or replace function public.puede_ver(c text, p text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.es_dueno() or (public.es_miembro(c) and exists (
    select 1 from public.publicaciones x where x.cliente_id = c and x.pid = p and x.visible));
$$;

-- ───────────────────────── Disparadores ─────────────────────────
-- Errores (revisión del lote 1): 403 igual para todo lo ajeno, exista o no; PT404, PT409, PT422 y PT429 salen tal cual
-- (un 40001 hacía que PostgREST reintentara 2 minutos y acabara en 504).

-- Lo que escribe un cliente lleva su nombre y la hora del servidor, diga lo que diga la petición (lección 89), con un tope
-- por minuto y autor: 20 comentarios o 10 aprobaciones. El id, el que pone su web (D-695: así un reintento no la guarda dos
-- veces, la clave no se repite) o, sin él (un portal de antes), uno nuevo.
create or replace function public.firmar() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  n integer;
begin
  if yo is null then raise exception 'sin permiso' using errcode = '42501'; end if;
  -- una escritura a la vez por persona: el tope cuenta también lo que entra en paralelo
  perform pg_advisory_xact_lock(hashtextextended(yo::text, 0));
  new.id := coalesce(new.id, gen_random_uuid());   -- el id lo pone la web (D-695): un reintento con el mismo choca con la clave
  new.hora := now();
  new.autor := yo;
  if tg_table_name in ('comentarios', 'comentarios_sesion') then   -- las dos tablas de comentarios, un solo tope (D-378)
    select (select count(*) from public.comentarios where autor = yo and hora > now() - interval '1 minute')
         + (select count(*) from public.comentarios_sesion where autor = yo and hora > now() - interval '1 minute') into n;
    if n >= 20 then raise exception 'demasiados comentarios seguidos: espera un minuto' using errcode = 'PT429'; end if;
  else
    select count(*) into n from public.aprobaciones where autor = yo and hora > now() - interval '1 minute';
    if n >= 10 then raise exception 'demasiadas decisiones seguidas: espera un minuto' using errcode = 'PT429'; end if;
  end if;
  if public.es_dueno() then
    new.autor_nombre := 'Kevin · Uribe Visuals';
    if tg_table_name in ('comentarios', 'comentarios_sesion') then new.de_kevin := true; new.resuelto := null; end if;
  else
    select m.nombre into new.autor_nombre from public.miembros m where m.user_id = yo and m.cliente_id = new.cliente_id;
    if new.autor_nombre is null then raise exception 'sin permiso' using errcode = '42501'; end if;
    if tg_table_name in ('comentarios', 'comentarios_sesion') then new.de_kevin := false; new.resuelto := null; end if;
  end if;
  return new;
end $$;

-- Una aprobación: primero, que sea de un cliente suyo (si no, el mismo 403 para todo); después, la versión vigente de una
-- publicación visible que espera su decisión (lecciones 86, 132). La fila se bloquea mientras se decide.
create or replace function public.comprobar_aprobacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  p public.publicaciones;
begin
  if not public.es_miembro(new.cliente_id) then raise exception 'sin permiso' using errcode = '42501'; end if;
  if not public.puede_decidir(new.cliente_id) then raise exception 'esta cuenta solo mira' using errcode = 'PT403'; end if;   -- D-266
  select * into p from public.publicaciones where cliente_id = new.cliente_id and pid = new.pid for update;
  if not found or not p.visible then raise exception 'publicación no encontrada' using errcode = 'PT404'; end if;
  if p.version <> new.version then raise exception 'la publicación ha cambiado: vuelve a mirarla' using errcode = 'PT409'; end if;
  if new.decision in ('aprobada', 'cambios') and p.estado not in ('por_aprobar', 'aprobada', 'cambios') then
    raise exception 'esta publicación no espera tu decisión' using errcode = 'PT409';
  end if;
  -- Retirar solo deshace una decisión tomada (no abre una que Kevin no ha pedido: revisión del lote 1).
  if new.decision = 'retirada' and p.estado not in ('aprobada', 'cambios') then
    raise exception 'no hay ninguna decisión que retirar' using errcode = 'PT409';
  end if;
  if new.decision <> 'cambios' then new.motivo := null; end if;
  return new;
end $$;

-- La decisión del cliente se ve al momento en su publicación (si sigue en esa versión y esperando decisión).
create or replace function public.aplicar_aprobacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('portal.desde_aprobacion', '1', true);
  update public.publicaciones
     set estado = case new.decision when 'aprobada' then 'aprobada' when 'cambios' then 'cambios' else 'por_aprobar' end
   where cliente_id = new.cliente_id and pid = new.pid and version = new.version
     and estado in ('por_aprobar', 'aprobada', 'cambios');
  perform set_config('portal.desde_aprobacion', '', true);
  return null;
end $$;

-- Un envío de Kevin: lleva la hora del servidor y, con la misma versión, no borra una decisión del cliente que su Mesa
-- aún no había leído al enviar (lección 88). El cambio que hace `aplicar_aprobacion` no pasa por aquí.
drop function if exists public.conservar_decision() cascade;
create or replace function public.al_enviar() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if current_setting('portal.desde_aprobacion', true) = '1' then return new; end if;
  -- el servidor vacía `video` al borrar su archivo (D-597): no es un envío de Kevin
  if current_setting('portal.desde_videos', true) = '1' then return new; end if;
  new.enviada := now();
  if tg_op = 'UPDATE' and new.version = old.version and new.estado in ('por_aprobar', 'aprobada', 'cambios')
     and old.estado in ('aprobada', 'cambios', 'por_aprobar')
     and exists (select 1 from public.aprobaciones a
                  where a.cliente_id = new.cliente_id and a.pid = new.pid and a.version = new.version
                    and a.hora > coalesce((select l.visto_hasta from public.lecturas l
                                            where l.user_id = auth.uid() and l.cliente_id = new.cliente_id), '-infinity'::timestamptz)) then
    new.estado := old.estado;
  end if;
  return new;
end $$;

-- El registro de un vídeo (D-596): al subirlo, la hora del servidor y sin quitar ni borrar; después, ruta, cliente, publicación,
-- subida y borrado no cambian, «quitado» guarda su primera hora (cambiar otra vez no la mueve; vaciarlo lo devuelve, p. ej. con
-- un «Deshacer») y uno ya borrado no se toca. El servidor, al borrar su archivo, pasa por aquí con `portal.desde_videos`.
-- Nunca un mes que la regla ya borra (dos meses atrás o antes, por el mes de Madrid): con una sesión no se hace que se borre un
-- vídeo, ni al apuntarlo ni al moverlo de mes (la Mesa no sube vídeos de esos meses). Y solo se apunta un vídeo que ya está en el
-- almacén (la Mesa lo apunta al acabar de subirlo): un registro tardío no apunta a nada.
create or replace function public.video_registro() returns trigger
  language plpgsql set search_path = '' as $$
declare
  v_corte text := to_char(date_trunc('month', now() at time zone 'Europe/Madrid') - interval '2 months', 'YYYY-MM');
begin
  if current_setting('portal.desde_videos', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.mes <= v_corte then raise exception 'ese mes ya no guarda vídeos (se borran a los dos meses)' using errcode = 'PT422'; end if;
    if new.ruta ~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$'
       and not exists (select 1 from storage.objects o where o.bucket_id = 'videos' and o.name = new.ruta) then
      raise exception 'ese vídeo no está en el almacén' using errcode = 'PT422';
    end if;
    new.subido := now(); new.quitado := null; new.borrado := null;
    return new;
  end if;
  if old.borrado is not null then raise exception 'ese vídeo ya se borró' using errcode = 'PT409'; end if;
  if new.mes is distinct from old.mes and new.mes <= v_corte then
    raise exception 'ese mes ya no guarda vídeos (se borran a los dos meses)' using errcode = 'PT422';
  end if;
  new.ruta := old.ruta; new.cliente_id := old.cliente_id; new.pub := old.pub; new.subido := old.subido; new.borrado := null;
  new.quitado := case when new.quitado is null then null when old.quitado is not null then old.quitado else now() end;
  return new;
end $$;

-- Un comentario: de un cliente suyo (o de Kevin) y en una publicación que puede ver.
create or replace function public.comprobar_comentario() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not (public.es_dueno() or public.es_miembro(new.cliente_id)) then raise exception 'sin permiso' using errcode = '42501'; end if;
  if not public.es_dueno() and not public.puede_decidir(new.cliente_id) then raise exception 'esta cuenta solo mira' using errcode = 'PT403'; end if;   -- D-266
  if not public.puede_ver(new.cliente_id, new.pid) then raise exception 'publicación no encontrada' using errcode = 'PT404'; end if;
  if not exists (select 1 from public.publicaciones p where p.cliente_id = new.cliente_id and p.pid = new.pid and p.version = new.version) then
    raise exception 'la publicación ha cambiado: vuelve a mirarla' using errcode = 'PT409';
  end if;
  return new;
end $$;

-- Un comentario de sesión (D-378): de un cliente suyo (o de Kevin), que decide, y en una sesión que ese cliente ve.
create or replace function public.comprobar_comentario_sesion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not (public.es_dueno() or public.es_miembro(new.cliente_id)) then raise exception 'sin permiso' using errcode = '42501'; end if;
  if not public.es_dueno() and not public.puede_decidir(new.cliente_id) then raise exception 'esta cuenta solo mira' using errcode = 'PT403'; end if;
  if not exists (select 1 from public.sesiones s where s.cliente_id = new.cliente_id and s.id = new.sesion) then
    raise exception 'sesión no encontrada' using errcode = 'PT404';
  end if;
  -- solo un esporádico comenta sus sesiones (D-378): de un mensual nadie lo leería
  if not exists (select 1 from public.clientes c where c.id = new.cliente_id and c.servicio = 'sesiones') then
    raise exception 'solo se comentan las sesiones de un esporádico' using errcode = 'PT403';
  end if;
  return new;
end $$;

-- Un id de cliente borrado no vuelve.
create or replace function public.cliente_nuevo() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.clientes_borrados b where b.id = new.id) then
    raise exception 'ese id de cliente ya se usó y se borró' using errcode = 'PT409';
  end if;
  return new;
end $$;

-- Un cliente nuevo: cada cuenta que solo mira lo ve también, con el nombre que ya tiene (D-266).
create or replace function public.cliente_observadores() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.miembros (user_id, cliente_id, nombre, observa)
  select distinct on (m.user_id) m.user_id, new.id, m.nombre, true from public.miembros m where m.observa order by m.user_id, m.nombre
  on conflict (user_id, cliente_id) do nothing;
  return null;
end $$;

drop trigger if exists aprobaciones_firmar on public.aprobaciones;
drop trigger if exists aprobaciones_comprobar on public.aprobaciones;
drop trigger if exists aprobaciones_1_comprobar on public.aprobaciones;
drop trigger if exists aprobaciones_2_firmar on public.aprobaciones;
-- Se disparan por orden alfabético: primero comprobar (permiso), después firmar.
create trigger aprobaciones_1_comprobar before insert on public.aprobaciones for each row execute function public.comprobar_aprobacion();
create trigger aprobaciones_2_firmar before insert on public.aprobaciones for each row execute function public.firmar();
drop trigger if exists aprobaciones_aplicar on public.aprobaciones;
create trigger aprobaciones_aplicar after insert on public.aprobaciones for each row execute function public.aplicar_aprobacion();
drop trigger if exists publicaciones_conservar on public.publicaciones;
drop trigger if exists publicaciones_enviar on public.publicaciones;
create trigger publicaciones_enviar before insert or update on public.publicaciones for each row execute function public.al_enviar();
drop trigger if exists videos_registro on public.videos;
create trigger videos_registro before insert or update on public.videos for each row execute function public.video_registro();
drop trigger if exists comentarios_firmar on public.comentarios;
drop trigger if exists comentarios_comprobar on public.comentarios;
drop trigger if exists comentarios_1_comprobar on public.comentarios;
drop trigger if exists comentarios_2_firmar on public.comentarios;
create trigger comentarios_1_comprobar before insert on public.comentarios for each row execute function public.comprobar_comentario();
create trigger comentarios_2_firmar before insert on public.comentarios for each row execute function public.firmar();
drop trigger if exists comentarios_sesion_1_comprobar on public.comentarios_sesion;
drop trigger if exists comentarios_sesion_2_firmar on public.comentarios_sesion;
create trigger comentarios_sesion_1_comprobar before insert on public.comentarios_sesion for each row execute function public.comprobar_comentario_sesion();
create trigger comentarios_sesion_2_firmar before insert on public.comentarios_sesion for each row execute function public.firmar();
-- Un cliente borrado, por cualquier vía, deja su id reservado; un id no se cambia (heredaría archivos y facturas de otro).
create or replace function public.cliente_borrado() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  insert into public.clientes_borrados (id) values (old.id) on conflict (id) do nothing;
  return null;
end $$;
create or replace function public.cliente_mismo_id() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id then raise exception 'el id de un cliente no se cambia' using errcode = 'PT409'; end if;
  return new;
end $$;
drop trigger if exists clientes_nuevo on public.clientes;
create trigger clientes_nuevo before insert on public.clientes for each row execute function public.cliente_nuevo();
drop trigger if exists clientes_observadores on public.clientes;
create trigger clientes_observadores after insert on public.clientes for each row execute function public.cliente_observadores();
drop trigger if exists clientes_borrado on public.clientes;
create trigger clientes_borrado after delete on public.clientes for each row execute function public.cliente_borrado();
drop trigger if exists clientes_mismo_id on public.clientes;
create trigger clientes_mismo_id before update on public.clientes for each row execute function public.cliente_mismo_id();

-- ───────────────────────── Permisos por fila ─────────────────────────

alter table public.duenos            enable row level security;
alter table public.clientes          enable row level security;
alter table public.clientes_borrados enable row level security;
alter table public.miembros          enable row level security;
alter table public.publicaciones     enable row level security;
alter table public.sesiones          enable row level security;
alter table public.meses             enable row level security;
alter table public.pagos             enable row level security;
alter table public.entregas          enable row level security;   -- D-297
alter table public.aprobaciones      enable row level security;
alter table public.comentarios       enable row level security;
alter table public.tareas_notas      enable row level security;   -- D-378
alter table public.comentarios_sesion enable row level security;  -- D-378
alter table public.lecturas          enable row level security;
alter table public.ajustes_entrada   enable row level security;   -- sin políticas: nadie con sesión lo ve (D-262)

-- Nada para quien no ha entrado; lo que puede intentar quien ha entrado (las políticas deciden sobre qué filas).
revoke all on public.duenos, public.clientes, public.clientes_borrados, public.miembros, public.publicaciones, public.sesiones,
  public.meses, public.pagos, public.entregas, public.aprobaciones, public.comentarios, public.lecturas, public.ajustes_entrada,
  public.tareas_notas, public.comentarios_sesion
  from anon, authenticated;
-- La clave secreta (solo en .env de Kevin) lo puede todo: altas, bajas y las pruebas. Explícito porque el proyecto se crea
-- sin «Automatically expose new tables».
grant all on public.duenos, public.clientes, public.clientes_borrados, public.miembros, public.publicaciones, public.sesiones,
  public.meses, public.pagos, public.entregas, public.aprobaciones, public.comentarios, public.lecturas, public.ajustes_entrada,
  public.tareas_notas, public.comentarios_sesion
  to service_role;
grant select on public.duenos, public.miembros to authenticated;
-- Kevin no borra clientes desde la página: se borran con `tools/web.mjs borrar-cliente` (antes sus archivos).
grant select, insert, update on public.clientes to authenticated;
grant select, insert, update, delete on public.sesiones, public.meses, public.pagos, public.entregas, public.tareas_notas to authenticated;
-- Publicaciones: Kevin escribe todo; nadie lee `vistas_hasta` (es solo una marca de sus envíos).
grant insert, update, delete on public.publicaciones to authenticated;
grant select (cliente_id, pid, mes, orden, tipo, nombre, fecha, sin_hora, caption, imagenes, estado, version, visible, enviada)
  on public.publicaciones to authenticated;
grant select (video) on public.publicaciones to authenticated;   -- D-596: lo nombra `firmar` y lo pinta el portal
-- El registro de los vídeos (D-596): solo Kevin, y por columnas (las horas y `borrado` las pone el servidor).
alter table public.videos enable row level security;
revoke all on public.videos from anon, authenticated;
grant all on public.videos to service_role;
grant select, insert (ruta, cliente_id, pub, mes, peso), update (mes, quitado) on public.videos to authenticated;
revoke execute on function public.video_registro() from public, anon, authenticated;
-- Aprobaciones y comentarios: sin el uuid del autor (basta su nombre).
grant select (id, cliente_id, pid, version, decision, motivo, diapositiva, autor_nombre, hora) on public.aprobaciones to authenticated;
grant insert (id, cliente_id, pid, version, decision, motivo, diapositiva) on public.aprobaciones to authenticated;
grant select (id, cliente_id, pid, version, diapositiva, texto, autor_nombre, de_kevin, hora, resuelto) on public.comentarios to authenticated;
grant insert (id, cliente_id, pid, version, diapositiva, texto) on public.comentarios to authenticated;
grant update (resuelto) on public.comentarios to authenticated;
grant select (id, cliente_id, sesion, texto, autor_nombre, de_kevin, hora, resuelto) on public.comentarios_sesion to authenticated;
grant insert (id, cliente_id, sesion, texto) on public.comentarios_sesion to authenticated;
grant update (resuelto) on public.comentarios_sesion to authenticated;
grant select, insert, update on public.lecturas to authenticated;
revoke execute on function public.es_dueno(), public.es_miembro(text), public.puede_ver(text, text), public.puede_decidir(text) from public, anon;
grant execute on function public.es_dueno(), public.es_miembro(text), public.puede_ver(text, text), public.puede_decidir(text) to authenticated;
revoke execute on function public.dueno_cuenta(), public.hora_codigo(), public.codigo_reciente(), public.mesa_yo(), public.sesion_viva() from public, anon;
grant execute on function public.dueno_cuenta(), public.hora_codigo(), public.codigo_reciente(), public.mesa_yo(), public.sesion_viva() to authenticated;
-- Los disparadores no se llaman por la API (S9, D-278): sin permiso de ejecutarlos para nadie. Siguen saltando en sus tablas
-- (PostgreSQL no mira ese permiso al dispararlos); llamarlos por /rest/v1/rpc ya fallaba, pero el aviso de seguridad de
-- Supabase los contaba como «Public Can Execute SECURITY DEFINER Function».
revoke execute on function public.firmar(), public.comprobar_aprobacion(), public.aplicar_aprobacion(), public.comprobar_comentario(),
  public.comprobar_comentario_sesion(), public.cliente_nuevo(), public.cliente_observadores(), public.cliente_borrado() from public, anon, authenticated;

drop policy if exists duenos_ver on public.duenos;
create policy duenos_ver on public.duenos for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists miembros_ver on public.miembros;
create policy miembros_ver on public.miembros for select to authenticated
  using (user_id = (select auth.uid()) or (select public.es_dueno()));

drop policy if exists clientes_ver on public.clientes;
create policy clientes_ver on public.clientes for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(id));
drop policy if exists clientes_kevin on public.clientes;
create policy clientes_kevin on public.clientes for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

drop policy if exists publicaciones_ver on public.publicaciones;
create policy publicaciones_ver on public.publicaciones for select to authenticated
  using ((select public.es_dueno()) or (visible and public.es_miembro(cliente_id)));
drop policy if exists publicaciones_kevin on public.publicaciones;
create policy publicaciones_kevin on public.publicaciones for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

drop policy if exists sesiones_ver on public.sesiones;
create policy sesiones_ver on public.sesiones for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(cliente_id));
drop policy if exists sesiones_kevin on public.sesiones;
create policy sesiones_kevin on public.sesiones for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

drop policy if exists meses_ver on public.meses;
create policy meses_ver on public.meses for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(cliente_id));
drop policy if exists meses_kevin on public.meses;
create policy meses_kevin on public.meses for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

drop policy if exists pagos_ver on public.pagos;
create policy pagos_ver on public.pagos for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(cliente_id));
drop policy if exists pagos_kevin on public.pagos;
create policy pagos_kevin on public.pagos for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- Entregas (D-297): el cliente (y la cuenta que solo mira) las ve; solo Kevin las escribe.
drop policy if exists entregas_ver on public.entregas;
create policy entregas_ver on public.entregas for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(cliente_id));
drop policy if exists entregas_kevin on public.entregas;
create policy entregas_kevin on public.entregas for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- Aprobaciones y comentarios: los de una publicación que se puede ver (una oculta, tampoco su conversación).
drop policy if exists aprobaciones_ver on public.aprobaciones;
create policy aprobaciones_ver on public.aprobaciones for select to authenticated
  using (public.puede_ver(cliente_id, pid));
-- Solo los clientes aprueban: Kevin aprueba en su Mesa; una cuenta que solo mira, tampoco (D-266).
drop policy if exists aprobaciones_cliente on public.aprobaciones;
create policy aprobaciones_cliente on public.aprobaciones for insert to authenticated
  with check (public.puede_decidir(cliente_id));

drop policy if exists comentarios_ver on public.comentarios;
create policy comentarios_ver on public.comentarios for select to authenticated
  using (public.puede_ver(cliente_id, pid));
drop policy if exists comentarios_escribir on public.comentarios;
create policy comentarios_escribir on public.comentarios for insert to authenticated
  with check (public.puede_ver(cliente_id, pid) and ((select public.es_dueno()) or public.puede_decidir(cliente_id)));
drop policy if exists comentarios_resolver on public.comentarios;
create policy comentarios_resolver on public.comentarios for update to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- Lo de un esporádico (D-378): sus tareas y notas visibles las lee el cliente y las escribe Kevin; los comentarios de una
-- sesión, los de una sesión que se ve (una oculta, tampoco su conversación), como los de una publicación.
drop policy if exists tareas_notas_ver on public.tareas_notas;
create policy tareas_notas_ver on public.tareas_notas for select to authenticated
  using ((select public.es_dueno()) or public.es_miembro(cliente_id));
drop policy if exists tareas_notas_kevin on public.tareas_notas;
create policy tareas_notas_kevin on public.tareas_notas for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));
drop policy if exists comentarios_sesion_ver on public.comentarios_sesion;
create policy comentarios_sesion_ver on public.comentarios_sesion for select to authenticated
  using ((select public.es_dueno()) or (public.es_miembro(cliente_id)
    and exists (select 1 from public.sesiones s where s.cliente_id = comentarios_sesion.cliente_id and s.id = comentarios_sesion.sesion)));
drop policy if exists comentarios_sesion_escribir on public.comentarios_sesion;
create policy comentarios_sesion_escribir on public.comentarios_sesion for insert to authenticated
  with check ((select public.es_dueno()) or public.puede_decidir(cliente_id));
drop policy if exists comentarios_sesion_resolver on public.comentarios_sesion;
create policy comentarios_sesion_resolver on public.comentarios_sesion for update to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- Lo leído es de Kevin («sin leer» en su Mesa).
drop policy if exists lecturas_mias on public.lecturas;
create policy lecturas_mias on public.lecturas for all to authenticated
  using (user_id = (select auth.uid()) and (select public.es_dueno()))
  with check (user_id = (select auth.uid()) and (select public.es_dueno()));

-- El registro de los vídeos es de Kevin (D-596); un cliente no lo ve.
drop policy if exists videos_kevin on public.videos;
create policy videos_kevin on public.videos for all to authenticated
  using ((select public.es_dueno())) with check ((select public.es_dueno()));

-- ───────────────────────── Archivos privados ─────────────────────────
-- Rutas: fotos/<cliente>/<sha256>.jpg (y -m.jpg), facturas/<cliente>/<id>.pdf. Solo Kevin lista, sube y borra; los
-- clientes no leen el almacén: la función `firmar` les da URL de 10 minutos (fotos) o 60 s (facturas) de lo que pueden ver.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/webp']),
       ('facturas', 'facturas', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists archivos_ver on storage.objects;
create policy archivos_ver on storage.objects for select to authenticated
  using (bucket_id in ('fotos', 'facturas') and (select public.es_dueno()));
drop policy if exists archivos_kevin_subir on storage.objects;
create policy archivos_kevin_subir on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos', 'facturas') and (select public.es_dueno()));
drop policy if exists archivos_kevin_cambiar on storage.objects;
create policy archivos_kevin_cambiar on storage.objects for update to authenticated
  using (bucket_id in ('fotos', 'facturas') and (select public.es_dueno()))
  with check (bucket_id in ('fotos', 'facturas') and (select public.es_dueno()));
drop policy if exists archivos_kevin_borrar on storage.objects;
create policy archivos_kevin_borrar on storage.objects for delete to authenticated
  using (bucket_id in ('fotos', 'facturas') and (select public.es_dueno()));

-- Los vídeos de los reels (D-595): `videos/<cliente>/<publicación de la Mesa>/<nombre nuevo en cada subida>.mp4|.mov`, solo MP4 y
-- MOV y 500 MB por archivo (524 288 000 bytes: la misma cifra en la Mesa; el tope global del proyecto lo pone `tools/web.mjs
-- videos`). Solo Kevin sube (también por partes, TUS) y firma para ver, con su sesión; con una sesión nadie cambia ni borra un
-- vídeo: los borra el servidor con la clave secreta (función `videos`, D-597), así que cambiar uno es subir otro con otro nombre.
-- Los clientes no leen el almacén: `firmar` les da la URL de lo que nombra una fila visible de su cliente (D-596). Y una política
-- restrictiva, como la de `mesa`: ninguna política futura, de nadie, abre `videos` a quien no es Kevin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 524288000, array['video/mp4', 'video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists videos_ver on storage.objects;
create policy videos_ver on storage.objects for select to authenticated
  using (bucket_id = 'videos' and (select public.es_dueno()));
drop policy if exists videos_subir on storage.objects;
create policy videos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (select public.es_dueno())
              and name ~ '^[a-z0-9][a-z0-9-]{0,39}/[a-z0-9][a-z0-9._-]{0,79}/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$');
drop policy if exists videos_solo_dueno on storage.objects;
create policy videos_solo_dueno on storage.objects as restrictive for all to public
  using (bucket_id <> 'videos' or (select public.es_dueno()))
  with check (bucket_id <> 'videos' or (select public.es_dueno()));
