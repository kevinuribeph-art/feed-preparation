#!/bin/sh
# Lo que arranca la máquina de la copia (D-1017). Pone en memoria (/dev/shm, nunca en el disco) la llave de la caja y la huella de su
# servidor, y lanza la orden de siempre, tools/copia-fuera.mjs. Al otro lado contesta rclone, que solo deja añadir copias: lo manda
# la línea de esa llave en la caja, no esta máquina. `base` lo intenta tres veces, con cinco minutos entre una y otra.
set -eu
umask 077
D=/dev/shm/copia
mkdir -p "$D"
if [ -n "${COPIA_LLAVE_B64:-}" ]; then
  printf %s "$COPIA_LLAVE_B64" | base64 -d > "$D/llave"
  printf %s "$COPIA_CONOCIDOS_B64" | base64 -d > "$D/conocidos"
  printf '{"nube":{"repositorio":"rclone:caja","programa":"ssh -i %s/llave -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=%s/conocidos -o ConnectTimeout=20 -o ServerAliveInterval=60 -p 23 %s"}}' "$D" "$D" "$COPIA_CAJA" > "$D/copia.json"
  export COPIA_ARCHIVO="$D/copia.json"
fi
unset COPIA_LLAVE_B64 COPIA_CONOCIDOS_B64 COPIA_CAJA
export RESTIC_CACHE_DIR=/tmp/restic
n=1
until node /app/tools/copia-fuera.mjs "$@"; do
  c=$?
  [ "${1:-}" = base ] && [ "$n" -lt 3 ] || exit "$c"
  n=$((n + 1)); echo "intento $n en cinco minutos"; sleep "${COPIA_OTRA_VEZ:-300}"
done
