-- La tarea de cada 30 minutos de la guardia de LaLiga (lote 6 de «Mesa 6.0», D-481). NO va en mesa.sql: la aplica
-- `node tools/web.mjs guardia-tarea <pruebas|real> si|no`, que antes cambia las tres marcas __GUARDIA_…__ por lo que toca
-- (comprobado por la orden: sin comillas ni espacios) y nunca imprime la llave. Se puede aplicar varias veces.
--   si  necesita pg_cron y pg_net ya encendidos (los enciende la tarea de los avisos, `avisos-tarea … si`: esta nunca enciende ni
--       apaga extensiones) y el esquema 8; guarda en Vault la dirección de la pasada (`mesa_guardia_url`) y su llave
--       (`mesa_guardia_llave`: la de GUARDIA_LLAVE, que solo sirve para la pasada; nunca la clave secreta del proyecto, porque pg_net
--       deja las cabeceras en claro en su cola, lección MS-8) y programa la tarea `mesa-guardia` cada 30 minutos: un POST a
--       …/guardia/pasada con `{}` y la llave leída de Vault en cada pasada (la orden de la tarea, en cron.job, no la lleva), 60 s
--       como mucho. Marca la guardia como encendida (`mesa.guardia_config`; desde ahora, si no lo estaba): con ella encendida, la
--       pasada de los avisos avisa si lleva 3 h sin mirar.
--   no  quita la tarea y sus dos secretos de Vault y la marca como apagada; las extensiones se quedan.

do $guardia$
declare
  v_acc text := '__GUARDIA_ACCION__';
  v_url text := '__GUARDIA_URL__';
  v_llave text := '__GUARDIA_LLAVE__';
  v_id uuid;
  v_esquema integer := 0;
begin
  if to_regclass('mesa.guardia_config') is null or to_regclass('mesa.ajustes') is null then
    raise exception 'falta servidor/mesa.sql con el esquema 8 (la guardia): node tools/web.mjs mesa …';
  end if;
  select coalesce((to_jsonb(a) ->> 'esquema')::integer, 0) into v_esquema from mesa.ajustes a where a.id;
  if coalesce(v_esquema, 0) < 8 then
    raise exception 'falta servidor/mesa.sql con el esquema 8 (la guardia): node tools/web.mjs mesa …';
  end if;
  insert into mesa.guardia_config (id) values (true) on conflict (id) do nothing;
  if v_acc = 'si' then
    if not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_cron')
       or not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_net') then
      raise exception 'enciende antes la tarea de los avisos (node tools/web.mjs avisos-tarea … si): pone pg_cron y pg_net';
    end if;
    if v_url !~ '^https://[a-z0-9]{10,40}\.supabase\.co/functions/v1/guardia/pasada$' then
      raise exception 'la dirección de la pasada no es la de la función guardia de este proyecto';
    end if;
    if v_llave !~ '^[A-Za-z0-9_-]{32,128}$' then raise exception 'la llave de la pasada no tiene forma'; end if;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_guardia_url';
    if v_id is null then perform vault.create_secret(v_url, 'mesa_guardia_url', 'Mesa: la dirección de la pasada de la guardia de LaLiga');
    else perform vault.update_secret(v_id, v_url); end if;
    v_id := null;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_guardia_llave';
    if v_id is null then perform vault.create_secret(v_llave, 'mesa_guardia_llave', 'Mesa: la llave de la pasada de la guardia (solo sirve para eso)');
    else perform vault.update_secret(v_id, v_llave); end if;
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-guardia';
    perform cron.schedule('mesa-guardia', '*/30 * * * *', $tarea$select net.http_post(
      url := (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_guardia_url'),
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json',
                   'x-guardia-llave', (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_guardia_llave')),
      timeout_milliseconds := 60000)$tarea$);
    update mesa.guardia_config c
       set encendida = true, encendida_desde = case when c.encendida and c.encendida_desde is not null then c.encendida_desde else now() end
     where c.id;
  elsif v_acc = 'no' then
    if to_regclass('cron.job') is not null then perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-guardia'; end if;
    if to_regclass('vault.secrets') is not null then delete from vault.secrets s where s.name in ('mesa_guardia_url', 'mesa_guardia_llave'); end if;
    update mesa.guardia_config c set encendida = false where c.id;
  else
    raise exception 'la acción es «si» o «no»';
  end if;
end $guardia$;
