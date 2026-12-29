# API Reference · 接口一览

Base URL: backend `:8000` (dev via Vite proxy, prod via nginx — both expose `/api` and `/media` same-origin).
All endpoints are **read-only**, return JSON (UTF-8), and need no auth.

## Lectures

### `GET /api/lectures`
Catalog list: `[{ id, number, title, title_en, unit, unit_en, excerpt, excerpt_en, tags[] }]`

### `GET /api/lectures/toc`
Light index for sidebars: `[{ id, number, title, title_en, unit, unit_en }]`

### `GET /api/lectures/{id}`
Full detail: catalog fields + `slug`, `summary` (markdown), `transcript`, `transcript_en`,
`podcasts: [{ id, episode, part, title, url }]` (`url` is a percent-encoded `/media/podcasts/...` path).
404 for unknown ids.

### `GET /api/lectures/{id}/insights`
`{ concepts: Concept[], entities: Entity[] }` linked via `covers` / `mentions` relations.

## Knowledge graph

### `GET /api/graph`
Full network: `{ nodes: [{ id:"lecture:13", name, name_en, type, raw_id, category }], edges: [{ source, target, relation_type }] }`
`category`: lecture=0 · concept=1 · entity=2. `relation_type`: `covers` / `mentions` / `related`.

### `GET /api/graph?lecture_id=N`
Per-lecture subgraph: the lecture plus all concepts/entities it links to, the lecture↔node edges, and relations **among** those anchor nodes (2-hop closure). 404 if the lecture does not exist.

## Node detail

- `GET /api/concepts/{id}` → `{ id, slug, name, english_name, category, tags[], excerpt, excerpt_en, content, content_en }`
- `GET /api/entities/{id}` → same shape with `etype` instead of `category`

## Podcasts

### `GET /api/podcasts`
`[{ id, episode, part, title, url, lectures: [{ id, number, title, title_en, unit, unit_en }] }]` ordered by episode.

### `GET /media/podcasts/{file}`
Raw audio (StaticFiles). Supports `Range` requests (206 Partial Content) — required for seeking.

## Search & stats

### `GET /api/search?q=&limit=20`
`{ lectures: […], concepts: […], entities: […] }` — case-insensitive substring (`ILIKE`, `%`/`_` escaped) over titles, English names, excerpts, tags and full text **including `*_en` fields**.

### `GET /api/stats`
`{ lectures, concepts, entities, relations, units: [{ id, number, title, unit, unit_en }] }` — `units` carries one representative lecture per unit, used for the home unit strip.

### `GET /health`
`{ "status": "ok" }`

## Frontend fetch contract

`frontend/src/api/client.ts` prefixes `VITE_API_BASE_URL` (default `""` = same origin) — keep new endpoints in this module and typed in `src/types/index.ts` so zh/en fallback logic (`pick`/`name` from `src/i18n.tsx`) applies consistently.
