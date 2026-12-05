-- La tarea de cada día del borrado de los vídeos de los reels (lote 7 de «Mesa 7.0», D-597). NO va en mesa.sql: la aplica
-- `node tools/web.mjs videos-tarea <pruebas|real> si|no`, que antes cambia las tres marcas __VIDEOS_…__ por lo que toca
-- (comprobado por la orden: sin comillas ni espacios) y nunca imprime la llave. Se puede aplicar varias veces.
--   si  necesita pg_cron y pg_net ya encendidos (los enciende la tarea de los avisos, `avisos-tarea … si`: esta nunca enciende ni
--       apaga extensiones) y el esquema 10; guarda en Vault la dirección de la pasada (`mesa_videos_url`) y su llave
--       (`mesa_videos_llave`: la de VIDEOS_LLAVE, que solo sirve para la pasada; nunca la clave secreta del proyecto, porque pg_net
--       deja las cabeceras en claro en su cola, lección MS-8) y programa la tarea `mesa-videos` a las 02:00 y a las 03:00 UTC (pg_cron
--       va en UTC: una de las dos es las 04:00 de Madrid, en invierno y en verano, y la función solo actúa en esa): un POST a
--       …/videos/pasada con `{}` y la llave leída de Vault en cada pasada (la orden de la tarea, en cron.job, no la lleva), 120 s
--       como mucho.
--   no  quita la tarea y sus dos secretos de Vault; las extensiones se quedan.

do $videos$
declare
  v_acc text := '__VIDEOS_ACCION__';
  v_url text := '__VIDEOS_URL__';
  v_llave text := '__VIDEOS_LLAVE__';
  v_id uuid;
  v_esquema integer := 0;
begin
  if to_regclass('mesa.ajustes') is not null then
    select coalesce((to_jsonb(a) ->> 'esquema')::integer, 0) into v_esquema from mesa.ajustes a where a.id;
  end if;
  if v_acc = 'si' then
    if coalesce(v_esquema, 0) < 10 or to_regprocedure('public.mesa_videos_pendientes(jsonb)') is null then
      raise exception 'falta servidor/mesa.sql con el esquema 10 (los vídeos): node tools/web.mjs mesa …';
    end if;
    if to_regclass('public.videos') is null then
      raise exception 'falta el registro de los vídeos: node tools/web.mjs videos …';
    end if;
    if not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_cron')
       or not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_net') then
      raise exception 'enciende antes la tarea de los avisos (node tools/web.mjs avisos-tarea … si): pone pg_cron y pg_net';
    end if;
    if v_url !~ '^https://[a-z0-9]{10,40}\.supabase\.co/functions/v1/videos/pasada$' then
      raise exception 'la dirección de la pasada no es la de la función videos de este proyecto';
    end if;
    if v_llave !~ '^[A-Za-z0-9_-]{32,128}$' then raise exception 'la llave de la pasada no tiene forma'; end if;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_videos_url';
    if v_id is null then perform vault.create_secret(v_url, 'mesa_videos_url', 'Mesa: la dirección de la pasada del borrado de los vídeos');
    else perform vault.update_secret(v_id, v_url); end if;
    v_id := null;
    select s.id into v_id from vault.secrets s where s.name = 'mesa_videos_llave';
    if v_id is null then perform vault.create_secret(v_llave, 'mesa_videos_llave', 'Mesa: la llave de la pasada de los vídeos (solo sirve para eso)');
    else perform vault.update_secret(v_id, v_llave); end if;
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-videos';
    perform cron.schedule('mesa-videos', '0 2,3 * * *', $tarea$select net.http_post(
      url := (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_videos_url'),
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json',
                   'x-videos-llave', (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'mesa_videos_llave')),
      timeout_milliseconds := 120000)$tarea$);
  elsif v_acc = 'no' then
    if to_regclass('cron.job') is not null then perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'mesa-videos'; end if;
    if to_regclass('vault.secrets') is not null then delete from vault.secrets s where s.name in ('mesa_videos_url', 'mesa_videos_llave'); end if;
  else
    raise exception 'la acción es «si» o «no»';
  end if;
end $videos$;
