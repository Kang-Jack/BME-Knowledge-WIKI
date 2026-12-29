#!/bin/sh
set -e

# Rebuild app.db from the mounted resource/ (full sync is idempotent and fast,
# and this avoids stale-schema errors when the image is upgraded in place).
if [ -d /srv/resource/wiki ]; then
  echo "[entrypoint] syncing knowledge base from /srv/resource ..."
  (cd /srv/backend && python scripts/sync.py)
else
  echo "[entrypoint] /srv/resource not mounted; skipping sync (using existing app.db if present)"
fi

exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --app-dir /srv/backend
