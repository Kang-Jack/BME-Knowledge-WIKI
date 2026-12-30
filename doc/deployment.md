# Deployment & Image Packaging · 部署与镜像打包

## Architecture recap

`docker-compose.yml` runs two services:

- **backend** — `python:3.12-slim` + uvicorn. The image contains code & deps only (~205 MB). Knowledge material is **bind-mounted read-only** (`./resource → /srv/resource`), so material updates never rebuild the image. The entrypoint re-runs `sync.py` on every boot (idempotent, seconds).
- **web** — `nginx` serving the Vite build (multi-stage: `node:22-alpine` builds `dist/`, registry overridable via `NPM_REGISTRY` build-arg) and reverse-proxying `/api/` + `/media/` to the backend with Range streaming (`proxy_buffering off`).

```bash
docker compose up -d --build          # first run / code changes
docker compose ps                     # both services Up
curl -s localhost:${WEB_PORT:-8780}/api/stats
```

Host port is configurable: create `.env` with `WEB_PORT=8580` (Linux examples) — compose default is `8780` (Windows Hyper-V reserves ranges like 8516–8615, which broke 8580 locally but not on Linux VMs).

## Image build commands (explicit)

Build context is the **project root** (so both Dockerfiles can reference `backend/` / `frontend/` paths):

```bash
docker build -f backend/Dockerfile  -t bme-knowledge-backend:latest .
docker build -f frontend/Dockerfile -t bme-knowledge-web:latest .

# Overridable registries (useful behind slow links):
docker build -f backend/Dockerfile  --build-arg PIP_INDEX_URL=https://pypi.org/simple -t bme-knowledge-backend .
docker build -f frontend/Dockerfile --build-arg NPM_REGISTRY=https://registry.npmjs.org -t bme-knowledge-web .
```

If Docker Hub is hard to reach, pre-pull bases through a mirror and re-tag, e.g.:

```bash
docker pull docker.m.daocloud.io/library/nginx:1.27-alpine \
  && docker tag docker.m.daocloud.io/library/nginx:1.27-alpine nginx:1.27-alpine
```

Housekeeping: `docker image prune -f` and `docker builder prune -f` after repeated `--build` cycles.

## Offline transfer (no registry)

To move images between machines without a registry:

```bash
docker save bme-knowledge-backend:latest bme-knowledge-web:latest | gzip > bme-images.tar.gz
# target machine:
gunzip -c bme-images.tar.gz | docker load
```

⚠️ `resource/` is NOT inside the images (bind mount) — transfer the repo or at least `resource/` alongside the images.

## Updating an existing deployment

| Change | What to ship | Command on the server |
|---|---|---|
| Material only (`resource/`) | the `resource/` folder | `docker compose up -d --force-recreate backend` |
| Backend code | `backend/` | `docker compose up -d --build --force-recreate backend` |
| Frontend | `frontend/` | `docker compose up -d --build web` |
| Mixed / unsure | full repo tarball | see below |

> **Gotchas**:
> 1. Plain `docker compose up -d` ignores bind-mounted file changes (no config delta → no restart). Always `--force-recreate backend` after touching `resource/`.
> 2. Bind mounts resolve at **container creation**. If an update deletes and re-extracts the project directory (`rm -rf bme-knowledge && tar xzf …`), the old container keeps mounting the deleted inode → `/srv/resource` appears empty inside and **all podcast audio 404s** while the API still lists episodes. After any full-tarball replacement use `docker compose up -d --build --force-recreate` (or `docker compose down` first).

Full-tarball workflow:

```bash
# local: package (skip regenerable dirs)
tar czf bme-deploy.tar.gz --exclude='node_modules' --exclude='dist' \
    --exclude='backend/data' --exclude='.git' bme-knowledge

# server: replace & rebuild
cd ~/bme-knowledge && docker compose down
cd ~ && rm -rf bme-knowledge && tar xzf bme-deploy.tar.gz && rm bme-deploy.tar.gz
cd bme-knowledge && docker compose down && docker compose up -d --build --force-recreate

# verify
docker logs bme-knowledge-backend-1 | grep Synced
curl -s -o /dev/null -w "%{http_code}\n" localhost:8780/
```

## Cloud VM deployment (example: InstaBox free tier)

A free 4 vCPU / 8 GiB Linux microVM with Docker preinstalled works well when the site only needs to be up a few hours a day (idle-pause ~30 min, hard run cap — check your account's `maxRunMinutes`).

```bash
npm install -g instabox && instabox login
instabox create --name bme --template agent-browser     # or reuse an existing machine
instabox cp ./bme-deploy.tar.gz bme:/data/home/bme-deploy.tar.gz
instabox ssh bme          # run the "server: replace & rebuild" block above,
                          # plus: echo "WEB_PORT=8580" > .env
instabox port publish bme 8580                          # public HTTPS URL
instabox snapshot save bme --name bme-$(date +%m%d)     # rollback point
```

Daily rhythm: `instabox resume bme` (<1 s, containers keep serving) / `instabox suspend bme` when done. Egress quota and usage: `instabox usage`.

## Traditional server (nginx / Caddy on any Linux host)

1. `docker compose up -d` (or run uvicorn directly + build the frontend statically).
2. Point your web server at port 80/443 and reverse-proxy `/api` and `/media` to `127.0.0.1:8000`; adapt `frontend/nginx.conf` (it already handles SPA fallback, gzip, Range-friendly media).
3. No secrets needed: the API is read-only; serve over HTTPS anyway if the podcast bandwidth matters.

## Serverless note (Vercel et al.)

The FastAPI + SQLite + 200 MB audio layout does **not** run on serverless functions as-is. To deploy on Vercel/Cloudflare Pages, pre-export the API: run `sync.py` at build time, dump every endpoint response to static JSON, make search client-side over that dump, and host the `.m4a` files as static assets (CDN handles Range). Code changes needed: `frontend/src/api/client.ts` fetch targets + a small export script. Consider this only if you need 24/7 static hosting.
