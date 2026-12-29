# Getting Started · 安装与本地运行

## Requirements / 环境要求

- Python **3.10+** (tested on 3.13) with pip
- Node.js **20+** (tested on 24) with npm
- Optional: Docker + Compose v2 for containerized runs

In mainland China the default registries may be slow; mirrors used in this project:

```bash
pip config set global.index-url https://mirrors.aliyun.com/pypi/simple   # or tuna
npm config set registry https://registry.npmmirror.com
```

## 1. Backend

```bash
cd backend
pip install -e .                # installs fastapi / sqlmodel / uvicorn[standard]

# Build the SQLite database from ./resource (idempotent, full rebuild)
python scripts/sync.py
# → Synced: lectures=25 concepts=90 entities=67 relations=567 podcasts=13 unresolved_links=0

# Run the API
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Verify: `curl http://127.0.0.1:8000/health` → `{"status":"ok"}`; interactive docs at `/docs`.

## 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api` and `/media` to `127.0.0.1:8000`, so no CORS or env setup is needed in development.

> Tip: Vite binds to `localhost` only by default. To test from a phone on the same Wi-Fi, run `npm run dev -- --host` and use the LAN URL it prints.

## 3. One-click scripts (Windows)

`install.bat` → installs backend deps + `npm install`.
`start-dev.bat` → starts uvicorn (:8000) and vite (:5173) in minimized windows.

## 4. Production build (frontend only)

```bash
cd frontend && npm run build     # tsc + vite build → frontend/dist/
npm run preview                  # optional local preview
```

Serve `dist/` from any static server and reverse-proxy `/api` + `/media` to the backend (see `frontend/nginx.conf` for a ready-made config). By default the frontend issues **same-origin** requests; set `VITE_API_BASE_URL` at build time only when the API lives on another origin.

## Updating content / 内容更新

Everything the site displays is derived from `resource/`. Edit/replace files there, then:

```bash
cd backend && python scripts/sync.py
```

…or simply restart the backend container (`docker compose up -d --force-recreate backend`) — the entrypoint re-runs the sync on every boot. See [data-pipeline.md](data-pipeline.md).

## Troubleshooting / 常见问题

| Symptom | Fix |
|---|---|
| `no such column …` from API | Database predates the models change → re-run `python scripts/sync.py` (full rebuild) |
| Empty pages, API reachable | Check browser console for `/api` proxy errors; make sure uvicorn runs on port 8000 |
| Audio won't seek | Requests must pass through the backend StaticFiles or nginx (Range supported); direct file:// or non-buffering-less proxies break seeking |
| Port 8580/8080 refused on Windows Docker | Windows reserves Hyper-V port ranges (e.g. 8516–8615); pick another `WEB_PORT` locally — Linux servers are unaffected |
