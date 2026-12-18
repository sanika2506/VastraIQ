#!/usr/bin/env bash
set -euo pipefail

if [[ -n "${MIGRATION_TARGET_URL:-}" ]]; then
  export MIGRATION_SOURCE_URL="$DATABASE_URL"
  export DATABASE_URL="$MIGRATION_TARGET_URL"
fi

case "$DATABASE_URL" in
  postgres://*) export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgres://}" ;;
  postgresql://*) export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgresql://}" ;;
esac

cd /app/backend
alembic upgrade head
if [[ -n "${MIGRATION_TARGET_URL:-}" ]]; then
  python /app/migrate_database.py
  unset MIGRATION_SOURCE_URL MIGRATION_TARGET_URL
fi
uvicorn main:app --host 127.0.0.1 --port 8000 &
api_pid=$!
trap 'kill "$api_pid" 2>/dev/null || true' EXIT

# Give the API time to finish importing before accepting public requests.
python - <<'PY'
import socket
import time

for _ in range(100):
    try:
        with socket.create_connection(("127.0.0.1", 8000), timeout=0.25):
            break
    except OSError:
        time.sleep(0.1)
else:
    raise SystemExit("VastraIQ API did not start")
PY

cd /app/frontend
node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-10000}" &
web_pid=$!
trap 'kill "$api_pid" "$web_pid" 2>/dev/null || true' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
wait -n "$api_pid" "$web_pid"
