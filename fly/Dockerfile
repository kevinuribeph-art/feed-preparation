# fly/Dockerfile — la imagen del portal en Fly.io (D-468): Caddy oficial, fijado por su huella, con fly/Caddyfile y portal/.
# Nada más entra (ni .env, ni tools/, ni tests/): lo copia a mano y .dockerignore deja fuera lo demás. Se construye desde la
# raíz del repo: flyctl deploy . --config fly/fly.toml --dockerfile fly/Dockerfile (la Action, o a mano desde git archive).
FROM caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
COPY fly/Caddyfile /etc/caddy/Caddyfile
COPY portal /srv/portal
# Sin _headers (sus cabeceras van en el Caddyfile) y con un .etag junto a cada archivo: el ETag sale del contenido, no de la
# fecha y el tamaño (un index.html con otro ?v= pesa lo mismo). Un archivo con punto (un .DS_Store, un borrador) no se
# sirve nunca: si lo hay, la imagen no se construye. Al final, el Caddyfile tiene que valer.
RUN rm -f /srv/portal/_headers \
 && ! find /srv -name '.*' | grep . \
 && find /srv -type f ! -name '*.etag' | while IFS= read -r f; do printf '"%s"' "$(sha256sum "$f" | cut -c1-32)" > "$f.etag"; done \
 && caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
