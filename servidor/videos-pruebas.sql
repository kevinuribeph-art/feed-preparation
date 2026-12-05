-- El borrado de los vídeos (lote 7 de «Mesa 7.0») · SOLO para el proyecto de PRUEBAS. Nunca va en mesa.sql ni al real: lo aplica
-- `node tools/web.mjs videos pruebas`, y `node tools/web.mjs videos real` no sigue si el real tiene `mesa.videos_pruebas`.
--   mesa.videos_pruebas   la marca (una fila): con ella, `mesa_videos_pendientes` acepta la `ahora` que le dé la pasada tal cual (sin
--                         ella, como mucho 5 min de diferencia con la del servidor), para probar la regla con el «hoy» movido.
-- Se puede aplicar varias veces.

do $$
begin
  if to_regclass('mesa.ajustes') is null then
    raise exception 'falta servidor/mesa.sql con el esquema 10 (los vídeos): node tools/web.mjs mesa pruebas';
  end if;
end $$;

create table if not exists mesa.videos_pruebas (
  id     boolean primary key default true check (id),
  puesta timestamptz not null default now()
);
insert into mesa.videos_pruebas (id) values (true) on conflict (id) do nothing;
revoke all on mesa.videos_pruebas from public, anon, authenticated, service_role;
alter table mesa.videos_pruebas enable row level security;
