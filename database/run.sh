#!/bin/sh
set -eu
# captures the selected option
cmd="${1:-}";
if [ $# -gt 0 ]; then shift; fi
PSQL="psql -v ON_ERROR_STOP=1 --single-transaction"

usage() {
  echo "uso: npm run <comando> [-- <args>]\n"
  echo "comandos:"
  echo "\tdb:init: roles + tablas (migraciones) + datos base"
  echo "\tdb:reset: borra todo y vuelve a correr db:init"
  echo "\tdb:roles: agrega o actualiza los roles y sus permisos"
  echo "\tdb:migrate: crea o actualiza las tablas con las migraciones de drizzle"
  echo "\tdb:base: carga los datos base necesarios para la app"
  echo "\tdb:drop: borra todos los objetos de la base de datos (conserva los roles)"
  echo "\tdb:seeds: imprime la lista de casos de prueba"
  echo "\tdb:seed -- <nombre>: carga un caso de prueba en una base recién inicializada"
  echo "\tdb:fresh -- <nombre>: borra todo, corre db:init y db:seed"
  echo "\tdb:help: muestra esta ayuda"
}

case "$cmd" in
  roles)
    $PSQL -v db_name="$PGDATABASE" \
          -v owner="$PGUSER" \
          -v backend_pass="$BACKEND_PASSWORD" \
          -v jason_pass="$JASON_PASSWORD" \
          -v juangonz_pass="$JUANGONZ_PASSWORD" \
          -v juandi_pass="$JUANDI_PASSWORD" \
          -v enrique_pass="$ENRIQUE_PASSWORD" \
          -f /db/roles/roles.sql -f /db/roles/privileges.sql
    ;;
  base)
    $PSQL -f /db/base/01_toponomia.sql -f /db/base/02_categoria_cliente.sql
    ;;
  drop)
    $PSQL -f /db/maintenance/drop.sql
    ;;
  seed)
    name="${1:?uso: seed <nombre>}"
    $PSQL -f "/db/seeds/$name.sql"
    ;;
  seeds)
    for f in /db/seeds/*.sql; do basename "$f" .sql; done
    ;;
  help)
    usage
    ;;
  *)
    echo "opción desconocida: '$cmd'\n"
    usage
    exit 1
    ;;
esac