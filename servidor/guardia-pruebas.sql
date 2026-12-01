-- La guardia de LaLiga (lote 6 de «Mesa 6.0») · SOLO para el proyecto de PRUEBAS. Nunca va en mesa.sql ni al real: lo aplica
-- `node tools/web.mjs guardia pruebas`, y `node tools/web.mjs guardia real` no sigue si el real tiene `mesa.guardia_pruebas`.
--   mesa.guardia_pruebas   la marca (una fila): con ella, `mesa_guardia_pasada` acepta la `ahora` que le dé la pasada tal cual (sin
--                          ella, como mucho 5 min de diferencia con la del servidor) y `mesa_guardia_correos_hecho` acepta
--                          `pruebas` (correos que nunca salen: quedan como enviados, con «pruebas»)
-- La función, en pruebas (GUARDIA_PRUEBAS=1), nunca se conecta a un servidor de correo. Se puede aplicar varias veces.

do $$
begin
  if to_regclass('mesa.guardia_config') is null then
    raise exception 'falta servidor/mesa.sql con el esquema 8 (la guardia): node tools/web.mjs mesa pruebas';
  end if;
end $$;

create table if not exists mesa.guardia_pruebas (
  id     boolean primary key default true check (id),
  puesta timestamptz not null default now()
);
insert into mesa.guardia_pruebas (id) values (true) on conflict (id) do nothing;
revoke all on mesa.guardia_pruebas from public, anon, authenticated, service_role;
alter table mesa.guardia_pruebas enable row level security;
