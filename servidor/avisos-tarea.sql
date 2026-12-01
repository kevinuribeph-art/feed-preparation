-- La tarea de cada minuto de los avisos del iPhone (lote 5 de «Mesa 6.0»). NO va en mesa.sql: la aplica
-- `node tools/web.mjs avisos-tarea <pruebas|real> si|no`, que antes cambia las tres marcas __AVISOS_…__ por lo que toca
-- (comprobado por la orden: sin comillas ni espacios) y nunca imprime la llave. Se puede aplicar varias veces.
--   si  enciende pg_cron y pg_net si no lo estaban (y lo apunta en mesa.avisos_config, para poder apagarlos al quitarla), guarda
--       en Vault la dirección de la pasada (`mesa_avisos_url`) y su llave (`mesa_avisos_tic`: la de AVISOS_TIC, que solo sirve
--       para la pasada; nunca la clave secreta del proyecto, porque pg_net deja las cabeceras en claro en su cola, lección MS-8) y
--       programa la tarea `mesa-avisos` cada minuto: un POST a …/avisos/tic con la llave leída de Vault en cada pasada (la orden de
--       la tarea, en cron.job, no la lleva). `mesa_avisos_probar` usa lo mismo para despertar a la función al momento.
--   no  quita la tarea y sus dos secretos de Vault; apaga pg_cron y pg_net solo si los encendió «si» y no queda ninguna otra tarea
--       en cron.job (p. ej. la de la guardia, `mesa-guardia`, que llama con pg_net: su orden es texto y no cuenta como dependencia,
--       así que sin mirarlo pg_net se apagaría y la guardia moriría en silencio; revisión del lote 6, M1), y pg_net además solo si
--       nada depende de él (si no, se quedan encendidos).

do $avisos$
declare
  v_acc text := '__AVISOS_ACCION__';
  v_url text := '__AVISOS_URL__';
  v_llave text := '__AVISOS_LLAVE__';
  v_id uuid;
  v_cron boolean;
  v_net boolean;
  v_tareas boolean := false;
begin
  if to_regclass('mesa.avisos_config') is null then
    raise exception 'falta servidor/mesa.sql con el esquema 7 (los avisos): node tools/web.mjs mesa …';
  end if;
  if v_acc = 'si' then
    if v_url !~ '^https://[a-z0-9]{10,40}\.supabase\.co/functions/v1/avisos/tic$' then
      raise exception 'la dirección de la pasada no es la de la función avisos de este proyecto';
    end if;
    if v_llave !~ '^[A-Za-z0-9_-]{32,128}$' then raise exception 'la llave de la pasada no tiene forma'; end if;
    v_cron := not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_cron');
    v_net := not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_net');
    if v_cron then create extension pg_cron with schema pg_catalog; end if;
    if v_net then create extension pg_net with schema extensions; end if;
    update mesa.avisos_config c set ext_cron = c.ext_cron or v_cron, ext_net = c.ext_net or v_net where c.id;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_avisos_url';
    if v_id is null then perform vault.create_secret(v_url, 'mesa_avisos_url', 'Mesa: la dirección de la pasada de los avisos');
    else perform vault.update_secret(v_id, v_url); end if;
    v_id := null;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_avisos_tic';
    if v_id is null then perform vault.create_secret(v_llave, 'mesa_avisos_tic', 'Mesa: la llave de la pasada de los avisos (solo sirve para eso)');
    else perform vault.update_secret(v_id, v_llave); end if;
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-avisos';
    perform cron.schedule('mesa-avisos', '* * * * *', $tarea$select net.http_post(
      url := (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_avisos_url'),
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json',
                   'x-avisos-tic', (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_avisos_tic')),
      timeout_milliseconds := 25000)$tarea$);
  elsif v_acc = 'no' then
    if to_regclass('cron.job') is not null then perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-avisos'; end if;
    if to_regclass('vault.secrets') is not null then delete from vault.secrets s where s.name in ('mesa_avisos_url', 'mesa_avisos_tic'); end if;
    select c.ext_cron, c.ext_net into v_cron, v_net from mesa.avisos_config c where c.id;
    if to_regclass('cron.job') is not null then   -- cron.job, en su propia consulta: sin pg_cron no se planifica
      v_tareas := exists (select 1 from cron.job);
    end if;
    if coalesce(v_cron, false) and not v_tareas and to_regclass('cron.job') is not null then
      drop extension pg_cron;
      update mesa.avisos_config c set ext_cron = false where c.id;
    end if;
    if coalesce(v_net, false) and not v_tareas then
      begin
        drop extension pg_net;   -- sin cascade: si algo depende de pg_net, falla y se queda encendido
        update mesa.avisos_config c set ext_net = false where c.id;
      exception when others then null;
      end;
    end if;
  else
    raise exception 'la acción es «si» o «no»';
  end if;
end $avisos$;
