#!/usr/bin/env bash
# Postgres local para desarrollo, con los datos de backend/.env (DATABASE_URL). Los datos viven FUERA del repo
# (~/.local/share/bluehouse-pg) para que sobrevivan a cualquier limpieza del proyecto.
#   scripts/dev-db.sh start | stop | status
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA="${BLUEHOUSE_PGDATA:-$HOME/.local/share/bluehouse-pg}"
PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -n1)"
[ -x "$PGBIN/initdb" ] || { echo "No encuentro los binarios de PostgreSQL (/usr/lib/postgresql/*/bin)"; exit 1; }

# Lee usuario, clave, puerto y base desde DATABASE_URL sin imprimirlos.
eval "$(python3 - "$ROOT/backend/.env" <<'PY'
import sys, shlex
from urllib.parse import urlparse, unquote
url = next(l.split("=", 1)[1].strip() for l in open(sys.argv[1]) if l.startswith("DATABASE_URL="))
u = urlparse(url.replace("postgresql+asyncpg", "postgresql"))
for k, v in {"DB_USER": unquote(u.username or "postgres"), "DB_PASS": unquote(u.password or ""), "DB_PORT": str(u.port or 5432), "DB_NAME": (u.path or "/postgres").lstrip("/")}.items():
    print(f"{k}={shlex.quote(v)}")
PY
)"

case "${1:-status}" in
  start)
    if [ ! -d "$DATA" ]; then
      if [ -n "$DB_PASS" ]; then
        PWFILE="$(mktemp)"; chmod 600 "$PWFILE"; printf '%s' "$DB_PASS" > "$PWFILE"
        "$PGBIN/initdb" -D "$DATA" -U "$DB_USER" --pwfile="$PWFILE" --auth=scram-sha-256 -E UTF8 >/dev/null
        rm -f "$PWFILE"
      else
        # DATABASE_URL sin contraseña: solo es aceptable porque el servidor escucha únicamente en localhost.
        "$PGBIN/initdb" -D "$DATA" -U "$DB_USER" --auth=trust -E UTF8 >/dev/null
      fi
    fi
    "$PGBIN/pg_ctl" -D "$DATA" -o "-p $DB_PORT -c listen_addresses=localhost -c unix_socket_directories=" -l "$DATA/server.log" -w start >/dev/null || true
    PGPASSWORD="$DB_PASS" "$PGBIN/psql" -h localhost -p "$DB_PORT" -U "$DB_USER" -d postgres -tAc "select 1 from pg_database where datname='$DB_NAME'" | grep -q 1 \
      || PGPASSWORD="$DB_PASS" "$PGBIN/createdb" -h localhost -p "$DB_PORT" -U "$DB_USER" "$DB_NAME"
    echo "PostgreSQL listo en localhost:$DB_PORT (base: $DB_NAME)";;
  stop)   "$PGBIN/pg_ctl" -D "$DATA" -m fast stop;;
  status) "$PGBIN/pg_isready" -h localhost -p "$DB_PORT";;
  *) echo "uso: $0 start|stop|status"; exit 1;;
esac
