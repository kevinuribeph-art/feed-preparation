# fly-copia/Dockerfile — la máquina de la copia (D-1017): se enciende una vez al día en Fly.io, vuelca la base de datos, la manda
# cifrada a la caja y se apaga. Nada escucha: sin puertos, sin servicios y sin dirección pública. Va en su propia aplicación, aparte
# de la del portal (fly/). La imagen, fijada por su huella; restic y las herramientas de Postgres 17, de los paquetes firmados de
# Alpine. Se construye con una copia de `git archive` (tools/copia-maquina.mjs), nunca desde el repo: no lleva ni un secreto.
FROM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
RUN apk add --no-cache restic postgresql17-client openssh-client-default \
 && pg_dump --version | grep -q ' 17\.' && restic version
COPY tools /app/tools
COPY fly-copia /app/fly-copia
USER node
ENTRYPOINT ["sh", "/app/fly-copia/entrar.sh"]
CMD ["base", "real", "--si"]
