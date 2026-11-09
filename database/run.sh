#!/bin/sh
set -eu
# captures the selected option
cmd="${1:-}";
if [ $# -gt 0 ]; then shift; fi
PSQL="psql -v ON_ERROR_STOP=1 --single-transaction"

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
  *)
    echo "run.sh [opcion] <args...>\n"
    echo "opciones:"
    echo "\troles: agrega roles a la base de datos"
    echo "\tbase: corre los datos base necesarios para casos de prueba"
    echo "\tdrop: borra todos los objetos de la base de datos"
    echo "\tseeds: imprime la lista de casos de prueba"
    echo "\tseed <nombre>: carga un caso de prueba"
    exit 1
    ;;
esac