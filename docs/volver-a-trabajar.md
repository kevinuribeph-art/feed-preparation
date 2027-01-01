# Volver a trabajar

Seis guiones para cuando algo se rompe: **restaurar una copia de Supabase**, **un Mac nuevo** (o un navegador que perdió sus
datos), **un proyecto de Supabase nuevo**, **traer archivos desde la copia de Hetzner** (uno borrado, o todo a un Mac nuevo),
**devolver la base de datos desde esa misma caja** y **las fotos, las facturas y los papeles que estaban en la nube**. Son para Kevin con Claude al lado. Cada orden de `tools/web.mjs` contra el real
necesita el OK de Kevin en ese momento. Los tiempos están calculados con un Mac de casa: no son una promesa. Sale de la revisión
del 16/12/2026 (3.1, 3.6 y 3.9) y de D-705.

Lo que hay que saber antes:
- La Mesa del Mac abre siempre con lo suyo, aunque no haya servidor (D-255): se puede seguir trabajando mientras se arregla.
- La copia diaria de Supabase (plan Pro: siete días, sin volver a una hora concreta) es **solo de la base**. Una foto o un vídeo
  borrados de Storage no vuelven con ella. Las fotos, las facturas y los papeles de Finanzas vuelven de la caja de Hetzner (guion 6) o, las
  fotos, desde el Mac; los vídeos, desde el SSD o desde Edits.
- Lo que solo vive en el servidor (lo que dicen los clientes en su web, quién leyó qué, la actividad y el historial) tiene una segunda
  copia, la que hace cada día una máquina de Fly en la caja de Hetzner (D-1015): guion 5. Esa misma máquina copia los archivos (D-1082): guion 6.
- Finanzas y Personal comparte la base: sus gastos vuelven con la copia, pero no las fotos de sus tiques. Su propia copia (Ajustes ›
  «Descargar copia», con contraseña) sí las lleva.

## 1 · Restaurar una copia de Supabase

Cuándo: el servidor real quedó mal (un esquema roto, datos borrados por error) y hay que volver a la copia de anoche.
En total, unos 45 minutos.

1. **Antes de tocar nada:** si la Mesa del Mac abre, «Exportar todo» al SSD (unos 20 min). Así lo de este Mac queda fuera
   del navegador pase lo que pase.
2. **Restaurar** en el panel de Supabase (Database → Backups) la copia que haga falta. 15 min, sobre todo de espera.
3. **Época nueva, justo después y antes de abrir ninguna Mesa:** `node tools/web.mjs mesa-epoca real --si`. Si una Mesa que
   iba por delante de la copia abre antes, el servidor le rechaza el cursor y hace lo mismo que con la época nueva; pero en
   cuanto alguien escribe en la copia restaurada eso deja de ser seguro, así que no lo dejes para luego. Lo que nunca se hace es
   poner la época nueva antes de restaurar.
4. **Finanzas y Personal, igual.** La copia devuelve atrás la base entera, también sus esquemas (`nucleo`, `finanzas` y `personal`), y
   `mesa-epoca` solo cambia la de la Mesa. Antes de abrirla en ningún aparato, desde `finanzas-personal`:
   `node tools/servidor.mjs epoca real --si` (D-729). Después abre primero el aparato que estaba al día y espera a «Al día». Luego:
   - en Ajustes › Llaves, anula las que ya habías anulado: una de antes de la copia vuelve a valer;
   - si cambiaste la clave de Finanzas después de la copia, vale otra vez la de antes. Si la cambiaste porque alguien la sabía, quítala:
     `node tools/servidor.mjs clave real --si`, en la app Terminal del Mac;
   - si volviste a una copia de antes del 23/12/2026, no están ni sus esquemas: primero `node tools/servidor.mjs aplicar real --si` y
     `node tools/servidor.mjs funcion real fp-anotar --si`.
5. **Abre primero la Mesa del Mac que estaba al día** (la que tenía el turno), sin cambiar nada antes en el iPhone ni en otro
   aparato: un cambio de otro aparato antes de que el Mac abra no se distingue de lo restaurado. Al ver la época nueva, la Mesa
   baja todo otra vez (D-705; si se corta o recargas a medias, sigue igual al volver):
   - lo que aquí era **más nuevo** que la copia restaurada (y lo que estaba en cola) va a «Quedó sin subir», con «al abrir llegó
     otra versión del servidor». La Mesa enseña lo restaurado;
   - lo que aquí iba atrasado se pone al día;
   - lo que la copia no tiene (lo que se creó después de la copia) sube solo, como nuevo;
   - lo que está igual no se toca.
6. **Repasa «Nube → Quedó sin subir»** (la pastilla «N sin subir» de arriba): «Subir encima» en lo tuyo que es más nuevo; «Descartar» en lo
   que no. 10–20 min, según lo que haya.
7. **En los demás navegadores y en el iPhone**, ábrelos después. Uno que iba atrasado solo se pone al día. Si aun así aparece
   algo en su «Quedó sin subir», es de antes: «Descartar», salvo que sepas que es más nuevo.
8. **Las fotos y los vídeos:** en el Mac, la comprobación de las fotos de la nube (`MESA.nube.comprobar()`, la que da «Comprobar»
   en verde) dice si falta alguna arriba, y `MESA.nube.subirTodo()` la sube otra vez. Los originales van aparte: `comprobar().originales` dice
   cuántos no están enteros arriba, y `MESA.nube.mudarOriginales()` sube solo esos (D-1072). Un vídeo que falte, desde el SSD o Edits.
9. **La web de los clientes:** «Web del cliente» → «Enviar todo» en cada cliente, porque su web volvió a lo de la copia.
10. **Comprobar:** `node tools/web.mjs actividad real 1` (solo lee) y una publicación de prueba con la cuenta de ensayo
   (`observador`, D-659).

Se pierde, como mucho, un día de lo que solo estaba en el servidor (lo de los clientes y la actividad).

## 2 · Un Mac nuevo, o un navegador que perdió sus datos

En total, 1 a 2 horas; la Mesa se puede usar a los 5 minutos.

Hace falta tenerlo antes, fuera del Mac viejo:
- la contraseña de la Mesa y la app con su código de entrada (D-262). Sin las dos, `rescate` (`node tools/web.mjs rescate real`)
  quita el código y cierra las sesiones;
- `.env` (claves de Supabase, Zernio, el buzón de los códigos y las de los avisos, la guardia, los vídeos y las copias), por ejemplo
  como nota segura en la app Contraseñas;
- el SSD, con los originales de las fotos y el último «Exportar todo»;
- el repositorio de las skills (`.claude/skill/`), que está en un GitHub privado.

Si el Mac viejo se perdió con su `.env` y sus notas, tráelos primero de la copia de Hetzner: guion 4.

Pasos:
1. **La Mesa** (5 min): instala la app de Claude, abre la Mesa en su navegador (ahí viven los originales de las fotos), entra con
   la contraseña y el código y pulsa «Entrar y traer tu Mesa». Baja todo; las fotos, en 2560 px, cuando se ven (D-259). Si en
   ese navegador había algo de antes, se aparta y no se sube.
2. **Los originales** (unos 30 min): comprueba la copia con `node tools/huellas.mjs <los .tar>` (1–2 min) e impórtala (clic
   derecho en el símbolo, «Importar…»; unos 10 min). Si la importación falla a medias, vuelve a importar la misma copia: termina
   lo que faltaba. Sin copia, lo que no esté en el SSD se queda en 2560 px (basta para Instagram, que usa 1440 como mucho).
3. **El repositorio** (unos 30 min): `git clone`, `.env` en su sitio con permisos 600 (`chmod 600 .env`), `gh auth login` y
   `fly auth login`. Comprueba con `node tools/web.mjs estado real` (solo lee).
4. **Las skills:** el repositorio de `.claude/skill/` en su sitio y, si cambió algo, sus `.skill` otra vez en claude.ai.
5. **El iPhone** no cambia; si entra otra vez, «Recibir avisos aquí» en «Ajustes» → «Avisos».

Se pierde lo que solo estaba en el Mac viejo: los originales que no estén en el SSD ni en un «Exportar todo», su «Quedó sin
subir» y las notas de `.claude/` sin copia.

## 3 · Un proyecto de Supabase nuevo

Cuándo: el proyecto real desaparece (cuenta suspendida, proyecto borrado, región caída). El Mac y el iPhone siguen. En total,
unas 4 horas (media jornada), con la Mesa del Mac usable todo el rato.

Si está la copia de la base (`node tools/copia-fuera.mjs estado --etiqueta=base`), devuélvela **después del paso 1 y antes del 2**: el
proyecto tiene que estar aún vacío, y en `.env` tienen que seguir las claves de siempre. Es el guion 5. Entonces vuelven también las
cuentas, lo de los clientes y Finanzas, y sobran los pasos 6, 10 y 11 y, del 7, `clave real` y «Restaurar copia».

| # | Paso | Quién | Tiempo |
|---|---|---|---|
| 1 | Proyecto nuevo en Fráncfort, plan Pro (lo piden los vídeos de 500 MB), esperar a que arranque y, en «Storage», subir a 500 MB el tope por archivo del proyecto: con menos de 200 MB, `mesa real` no entra (D-1032) | Kevin, en el panel | 10 min |
| 2 | Claves nuevas (`sb_publishable_…`, `sb_secret_…`) y un token de gestión solo para ese proyecto, al final de `.env` | Kevin | 10 min |
| 3 | `esquema real`, `entrada real`, `mesa real --si` y `funciones real`. Con el timbre (D-1053): si `actividad real` enseña un `timbre_fallo` que dice «sin tiempo real», `mesa real --si` otra vez cuando Supabase lo haya puesto; mientras, la Mesa funciona igual | Claude | 10 min |
| 4 | `zernio real --si`, `avisos real --si`, `avisos-tarea real si --si` y `avisos-zernio real si --si` | Claude | 10 min |
| 5 | `guardia real --si`, `guardia-tarea real si --si`, `caducidades real poner --si` (las fechas, de `.claude/guardia.json`), `videos real --si` y `videos-tarea real si --si` | Claude | 15 min |
| 6 | La cuenta de Kevin: `dueno`, el código de su app (uno nuevo) y `codigo real si --si` | Kevin y Claude | 15 min |
| 7 | Finanzas y Personal, desde `finanzas-personal` y siempre después de `esquema real` y `mesa real`, porque usa `public.es_dueno()`: la dirección y la clave pública nuevas en `app/nucleo.js` y `app/_headers`; su token (`node tools/servidor.mjs token`, en la app Terminal); `aplicar real --si`, `funcion real fp-anotar --si` y `clave real --si` (en la app Terminal); publicar; entrar, poner tu clave y «Restaurar copia» con la última que descargaste; y una llave y unos atajos nuevos para el iPhone (D-729) | Claude, con el OK de Kevin, y Kevin lo de la app Terminal | sin medir |
| 8 | La dirección y la clave pública nuevas donde se nombran (`portal/config.js`, `mesa/mesa.js`, `mesa/_headers`, `portal/_headers` y `fly/Caddyfile`), la versión, `node tests/mesa-carpeta.mjs` y `node tests/fly.mjs`; PR, fusionar, Pages y Fly | Claude, con el OK de Kevin | 45 min |
| 9 | La Mesa del Mac contra el servidor vacío: «Usar aquí» y `MESA.nube.subirTodo()`, con las fotos desde los originales | sola, en segundo plano | 30–60 min |
| 10 | «Web del cliente» → «Enviar todo» en cada cliente | Kevin | 20 min |
| 11 | Las altas del portal otra vez, una por persona (`alta real … --si`): cada una recibe la bienvenida y entra con un código | Claude, con el OK de Kevin | 20 min |
| 12 | El iPhone: entrar y «Recibir avisos aquí» (la suscripción vieja no vale con las claves de avisos nuevas) | Kevin | 5 min |
| 13 | Comprobar: `cuentas real`, `actividad real` y una publicación de prueba con la cuenta de ensayo | Claude | 15 min |

Sin probar contra un proyecto nuevo de verdad: que el Mac, con la época nueva, lo marque todo sin versión y lo suba (NS4.8 de
`tests/nube-simulada.mjs`) y que un segundo aparato no lo tome (NS15.7).

Sin la copia de la base no vuelve lo que solo estaba en el servidor: lo que dijeron los clientes en su web, quién leyó qué, la actividad de 90 días, el
historial de 30 días, los avisos ya enviados y lo que contó Zernio. Los vídeos de los reels, solo si se suben otra vez.

## 4 · Desde la copia de Hetzner

Cuándo: se borró o se estropeó algo en el Mac (4a), o el Mac se perdió entero (4b). La copia la hace cada noche
`tools/copia-fuera.mjs` (D-992 a D-995), cifrada en el Mac antes de salir. Lleva las carpetas de `.claude/copia.json`, con `.env` y
`.claude/` dentro. **No lleva** la llave con la que entra en la caja ni, si esa noche no estaba conectado, el SSD (sí la última vez que
lo estuvo: `estado` dice de cuándo es la copia de cada carpeta).

`restaurar` nunca escribe encima de nada: trae a una carpeta nueva o vacía, y dentro va la ruta entera
(`<destino>/Users/<usuario>/…`). Sin `--si`, solo dice qué traería, cuánto ocupa y si cabe. Si se corta, la misma orden sigue donde iba.

### 4a · Algo que falta, con el Mac bien

1. `node tools/copia-fuera.mjs estado`: la última copia buena y de cuándo es la de cada carpeta.
2. `node tools/copia-fuera.mjs restaurar <carpeta nueva> --solo=<ruta entera de lo que falta>`, y otra vez con `--si`. Trae la última
   copia buena que lo tenga, aunque se borrara hace días.
3. Compara con lo que haya aquí, antes de mover nada: `diff -rq <ruta de aquí> <carpeta nueva><ruta entera>`. Lo que no diga nada
   es igual.
4. Mueve a su sitio solo lo que falta y borra la carpeta nueva: lleva las claves si trajiste el repositorio.

Si lo que hay está estropeado y la última copia también lo lleva así, una de antes: `estado --todas` da el identificador de cada una,
y `restaurar … --copia=<id>` trae esa.

### 4b · Un Mac nuevo, sin nada del viejo

Hace falta tenerlo fuera del Mac: **la contraseña de la copia** (`COPIA_CLAVE`, en la app Contraseñas; sin ella la copia no se puede
leer, y nadie puede recuperarla) y la entrada a la cuenta de Hetzner. Todo, en la app Terminal.

1. **Una llave nueva para la caja** (la vieja no va en la copia):
   - `ssh-keygen -t ed25519 -N '' -f ~/.ssh/<llave>`;
   - en el panel de Hetzner, en la caja: «External Reachability» y «SSH Support» encendidos y, si no la sabes, una contraseña nueva de
     la caja;
   - `cat ~/.ssh/<llave>.pub | ssh -p23 <usuario>@<caja> install-ssh-key`: pide la contraseña de la caja. La llave tiene que ir con
     esta orden, que la deja en los dos formatos que usa Hetzner y no pisa las que haya;
   - `sftp -i ~/.ssh/<llave> <usuario>@<caja>`, una vez: enseña la huella del servidor. Solo si es una de las que publica Hetzner en
     su documentación, «yes». Con `ls` se ve la carpeta de la copia.
2. **Si el Mac viejo se perdió o lo robaron, ahora, antes de traer nada:** su llave entra en la caja sin contraseña y puede borrar la
   copia. En ese mismo `sftp`, baja `.ssh/authorized_keys`, deja solo las líneas de la llave nueva y súbelo otra vez; comprueba que
   sigues entrando. Y cambia las claves que llevaba su `.env`: Supabase, Zernio y el buzón (`COPIA_CLAVE` iba también, pero sin la
   llave no sirve de nada). Después, «SSH Support» se puede apagar: la copia no lo usa.
3. **Node, git y restic.** Node, de nodejs.org. git, con las Command Line Tools: `xcode-select --install`. restic, de sus versiones
   oficiales en GitHub y con `curl`, no con el navegador (macOS pondría el programa en cuarentena):
   - `mkdir -p ~/.local/bin` y, en una carpeta vacía,
     `curl -LO https://github.com/restic/restic/releases/download/v<versión>/restic_<versión>_darwin_arm64.bz2` y lo mismo con
     `SHA256SUMS`;
   - `shasum -a 256 -c SHA256SUMS --ignore-missing` tiene que decir «OK»;
   - `bunzip2 restic_<versión>_darwin_arm64.bz2`, muévelo a `~/.local/bin/restic` y `chmod 755 ~/.local/bin/restic`.
4. **El repositorio de la Mesa:** `git clone`; un `.env` con una sola línea, `COPIA_CLAVE=…` (la escribe Kevin; `chmod 600 .env`), y
   `.claude/copia.json` a mano: `{"repositorio": "sftp:<usuario>@<caja>:<carpeta>", "llave": "/Users/<usuario>/.ssh/<llave>",
   "rutas": ["/Users/<usuario>/Documents"]}`.
5. **Traerlo:** `node tools/copia-fuera.mjs estado` enseña las copias, cuál es la última buena y de cuándo es la de cada carpeta.
   `restaurar ~/Vuelta` dice cuánto ocupa todo; lo urgente antes, con `--solo=/Users/<usuario>/Documents/CODE`; y con `--si`. Lo que solo
   estaba en el SSD, a otra carpeta y con `--solo=/Volumes/<SSD>`. Si no hubiera ni repositorio de la Mesa, con restic a secas (pide la
   contraseña): `~/.local/bin/restic -r sftp:<usuario>@<caja>:<carpeta> -o sftp.args='-i ~/.ssh/<llave>' snapshots`; la última buena es
   la que nombra la última con la etiqueta `buena-mac`; y lo mismo con `restore <id> --target ~/Vuelta` en vez de `snapshots`.
6. **A su sitio:** mueve cada carpeta con el Finder (⌘⇧. enseña las que empiezan por punto). `.env` y `.claude/` vuelven con el
   repositorio; comprueba `chmod 600 .env`, con las claves nuevas si las cambiaste.
7. **Sigue por el guion 2** (la Mesa, los originales, `gh` y `fly`). Los originales, del último «Exportar todo». Si la copia lleva también la
   carpeta del navegador de la app de Claude, es el último recurso: va tal cual estaba esa noche, y volver a abrirla en otro Mac está
   sin probar.
8. **La copia de cada noche, otra vez:** `.claude/copia.json` es ya el de antes; cambia en él `llave` si se llama distinto, y
   `node tools/copia-fuera.mjs programar --si`, con Kevin delante: macOS pregunta si «node» puede leer Documentos (y el SSD), y hay que
   pulsar «Permitir». La orden espera a verla arrancar y manda un aviso de prueba.

Si una orden dice que la caja está cerrada y no hay otra copia en marcha: `~/.local/bin/restic -r … -o … unlock`, como en el paso 5; solo
quita los cierres viejos, nunca una copia.

Sin probar: 4b entero, en un Mac nuevo de verdad.

## 5 · La base de datos, desde la copia de la nube

Cuándo: el proyecto de Supabase ya no está, o sus propias copias no sirven (para volver a una de sus siete, el guion 1 es más corto). La
copia la hace cada día una máquina de Fly (D-1015 a D-1017), en otra carpeta de la caja y con otra contraseña, `COPIA_NUBE_CLAVE`, que
vive en `.env`. **Lleva** la base entera: la Mesa, la web de los clientes, Finanzas y Personal, y las cuentas con su contraseña y su
código. **No lleva** las fotos ni los demás archivos (guion 6), los vídeos, las funciones, los secretos, los ajustes de entrada, las sesiones abiertas ni las tareas
programadas, ni los permisos del timbre (D-1053): eso lo ponen las órdenes de siempre.

Nunca devuelve nada a un proyecto con algo dentro, ni al real ni al de pruebas: solo a uno nuevo y vacío. Ensayado el 01/01/2027 con la base
de pruebas: la vuelta tardó un minuto y salió igual.

1. **Qué copia hay:** `node tools/copia-fuera.mjs estado --etiqueta=base`, y `comprobar --etiqueta=base` la baja y mira que está entera.
2. **El proyecto nuevo,** en Fráncfort y sin tocar nada dentro (Kevin, en el panel). Al final de `.env`, `SUPABASE_ENSAYO_REF` (su
   identificador) y `SUPABASE_ENSAYO_CLAVE` (la contraseña de su base, la que se pone al crearlo). **No cambies aún `SUPABASE_REF`:** es como
   la orden sabe cuál es el de siempre, y si los dos son el mismo se niega.
3. **Devolverla,** desde Fly, porque el Mac no lleva las herramientas de Postgres: Kevin entra con `fly auth login` en la Terminal y
   después `node tools/copia-fuera.mjs maquina volver real` dice lo que haría; con `--si`, lo lanza. Es una máquina de un solo uso.
   `fly logs -a <aplicación> --no-tail` enseña cómo acaba: tiene que decir `"igual": true`, que es que ha vuelto a leer la base nueva
   entera y coincide cosa a cosa y fila a fila con la copia (no mira de quién es cada cosa, ni las extensiones). Si la copia se corta o algo
   no entra, no se queda nada a medias y se puede repetir. Si dice `"igual": false`, enseña en qué: con Claude, antes de seguir; para
   repetirla hace falta otro proyecto vacío.
4. **Los archivos,** con `SUPABASE_REF` todavía sin cambiar: guion 6, B. **Después, lo que la copia no lleva:** guion 3, pasos 2 a 5 (ahora sí, las claves
   del proyecto nuevo en `.env`). Y la época nueva de la Mesa y de Finanzas antes de abrir nada (guion 1, pasos 3 y 4).
5. **Seguir** por el guion 3, pasos 7, 8, 9, 12 y 13. En el Mac, lo más nuevo que la copia va a
   «Quedó sin subir» (guion 1, pasos 5 a 7), y las fotos que falten se suben con `MESA.nube.subirTodo()`.
6. **La copia de cada día** apunta al proyecto que ya no está: `node tools/web.mjs copia-archivos real --si`, `node tools/web.mjs copia-rol
   real --si` y `node tools/copia-fuera.mjs maquina poner real --si`, que además quita de Fly la contraseña del proyecto nuevo. Quita de `.env` las líneas `SUPABASE_ENSAYO_…` y, al acabar,
   `fly auth logout`.

Se pierde, como mucho, lo del último día que solo estaba en el servidor.

## 6 · Las fotos, las facturas y los papeles que estaban en la nube

Cuándo: falta un archivo en la nube, se perdió el SSD con los originales, o hay que llenar un proyecto de Supabase nuevo. La máquina de Fly
copia cada día lo nuevo de cuatro almacenes (D-1082): `originales` (las fotos enteras), `mesa` (las que usa la Mesa), `facturas` y
`finanzas`. **No lleva** las fotos de la web de los clientes (se mandan otra vez con «Enviar todo») ni los vídeos (SSD o Edits). Lo que se
borró en la nube sigue en la copia. Todo esto solo lee de la caja, y se hace desde el Mac, sin Fly y sin Supabase.

Qué hay: `node tools/copia-fuera.mjs estado --etiqueta=nube`. Que está bien: `comprobar --etiqueta=nube --n=20` baja 20 al azar y compara su huella.

**A · A una carpeta:**
1. `node tools/copia-fuera.mjs restaurar ~/Vuelta-nube --etiqueta=nube` dice cuántos archivos son y cuánto ocupan; con `--solo=originales`, solo un
   almacén, y con `--solo=/originales/<huella>.jpg`, solo uno. Con `--si`, los trae: junta las copias de todos los días, del que cambió deja el
   último y al acabar comprueba la huella de cada uno: `iguales` tiene que ser `comprobados`. Si se corta, la misma orden sigue.
2. Los archivos se llaman por su huella, no por su nombre: qué foto es cada una lo sabe la Mesa (`mesa.archivos` en la base). Para devolver los
   originales a la Mesa con su nombre, el «Exportar todo» es más corto; esto es para cuando no lo hay.

**B · A un proyecto de Supabase nuevo**, después de devolver la base (guion 5, paso 3) y antes de cambiar `SUPABASE_REF` en `.env`: si
los dos son el mismo, se niega.
1. En `.env`, además de `SUPABASE_ENSAYO_REF`, `SUPABASE_ENSAYO_SECRETA`: la clave secreta (`sb_secret_…`) de ese proyecto. La pone Kevin.
2. Tráelos a una carpeta (A). Si alguno no llega igual, la orden dice cuál, y el paso 3 sube los demás y ese no: búscalo en el Mac o en el SSD.
3. `node tools/copia-fuera.mjs volver-archivos ~/Vuelta-nube` dice cuántos subiría; con `--si`, los sube. Solo a ese proyecto, nunca al real ni al de
   pruebas, y nunca encima de otro: si se corta, la misma orden sigue. Al acabar todo, comprueba en la Mesa con
   `MESA.nube.comprobar()`.
4. La primera copia de cada día en el proyecto nuevo los vuelve a bajar todos una vez (su hora es nueva); en la caja no ocupan el doble.

Un cliente que se va y pide que se borre lo suyo también de la copia: aún no hay orden. Con la llave del Mac (la de la máquina no puede borrar),
`restic rewrite --tag nube --exclude "/originales/<huella>.jpg" --forget` y `restic prune`. Probado una vez con una caja de prueba; antes de hacerlo de
verdad, con Claude: la tanda reescrita pierde su marca, y hasta ponerle otra (con su lista sin ese archivo) y quitar su fila de `mesa.espejo`, la copia
de cada día se para y los archivos de esa tanda no vuelven con `restaurar`.
