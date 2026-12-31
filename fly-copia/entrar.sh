#!/bin/sh
# Lo que arranca la máquina de la copia (D-1017). Pone en memoria (/dev/shm, nunca en el disco) la llave de la caja y la huella de su
# servidor, y lanza la orden de siempre, tools/copia-fuera.mjs. Al otro lado contesta rclone, que solo deja añadir copias: lo manda
# la línea de esa llave en la caja, no esta máquina. `base` lo intenta tres veces, con cinco minutos entre una y otra; un 3 es que la
# copia está y solo faltó apuntarla: no se repite. (COPIA_MEMORIA y COPIA_APP, solo para las pruebas.)
set -eu
umask 077
D=${COPIA_MEMORIA:-/dev/shm}/copia
APP=${COPIA_APP:-/app}
mkdir -p "$D"
if [ -n "${COPIA_LLAVE_B64:-}" ]; then
  printf %s "$COPIA_LLAVE_B64" | base64 -d > "$D/llave"
  printf %s "$COPIA_CONOCIDOS_B64" | base64 -d > "$D/conocidos"
  # La dirección, en la configuración de ssh: así no va en los argumentos de nadie
  printf 'Host caja\n  HostName %s\n  User %s\n  Port 23\n  IdentityFile %s/llave\n  IdentitiesOnly yes\n  BatchMode yes\n  StrictHostKeyChecking yes\n  UserKnownHostsFile %s/conocidos\n  ConnectTimeout 20\n  ServerAliveInterval 60\n' \
    "${COPIA_CAJA#*@}" "${COPIA_CAJA%@*}" "$D" "$D" > "$D/ssh"
  printf '{"nube":{"repositorio":"rclone:caja","programa":"ssh -F %s/ssh caja","caja":"%s"}}' "$D" "$COPIA_CAJA" > "$D/copia.json"
  export COPIA_ARCHIVO="$D/copia.json"
fi
unset COPIA_LLAVE_B64 COPIA_CONOCIDOS_B64 COPIA_CAJA
export RESTIC_CACHE_DIR=/tmp/restic
n=1
until node "$APP/tools/copia-fuera.mjs" "$@"; do
  c=$?
  [ "${1:-}" = base ] && [ "$c" != 3 ] && [ "$n" -lt 3 ] || exit "$c"
  n=$((n + 1)); echo "intento $n en cinco minutos"; sleep "${COPIA_OTRA_VEZ:-300}"
done
