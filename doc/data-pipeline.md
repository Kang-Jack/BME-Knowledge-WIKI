# Data Pipeline · 素材结构与数据同步

Everything displayed by the site is generated from plain markdown + audio under `resource/`. There is no manual database editing.

## Material layout

```
resource/
├── wiki/
│   ├── index.md
│   ├── sources/    25 lecture pages (slug: "13-cardiovascular-physiology")
│   ├── concepts/   90 concept pages   — YAML frontmatter: title, english_name, tags,
│   │                                    related: [[slug], …], sources: ["13. Cardiovascular Physiology.md", …]
│   └── entities/   67 entity pages    — same schema; body may contain a "## English" section
├── lectures/       original transcripts, `<n>. <Title>.md` (zh) + `-en`/`_en` variants
│                   zh files may start with a `# title: "…"` metadata line before the real H1
├── podcasts/       13 .m4a audio files (Chinese names/OK — URLs are percent-encoded)
└── podcasts.json   episode manifest: { file, episode, part, title, lectures:[…] }
```

## How `sync.py` builds the database

`backend/scripts/sync.py` wipes and rebuilds five tables — **full rebuild is idempotent and deterministic**, safe to run any time:

1. **lecture** ← `wiki/sources/*.md`. Lecture number parsed from the page title; `title` = first non-metadata H1 of the matched zh transcript; `title_en` from filename; `summary` = wiki page body; `transcript` / `transcript_en` = matched zh / `-en` lecture files (matched by normalized filename, falling back to lecture number).
2. **concept / entity** ← `wiki/{concepts,entities}/*.md`, ids assigned by sorted slug (stable). `content_en` / `excerpt_en` extracted from the `## English` section.
3. **Unit grouping** — hard-coded 12-unit map by lecture number (see `UNITS` / `UNIT_EN` in sync.py). Adjust here if the course structure changes.
4. **relation** — edges derived from frontmatter:
   - lecture → concept `"covers"` and lecture → entity `"mentions"` (from each page's `sources` list)
   - `related: [[slug]]` among concepts/entities → `"related"` (deduplicated unordered pairs)
5. **podcast** ← `podcasts.json`; entries whose audio file is missing are skipped with a warning. Coverage stats are printed (`[INFO] lectures without podcast …`).

Unresolved `[[links]]` are counted and printed (`unresolved_links` should be 0).

## Common content operations

| Task | Steps |
|---|---|
| Add a lecture | Drop transcript into `lectures/`, wiki page into `wiki/sources/`, extend the `UNITS` map if it opens a new unit, run sync |
| Add concepts/entities | New markdown in `wiki/concepts|entities/` with frontmatter (`sources`, `related`, `tags`, `english_name`; add a `## English` section for EN) → sync |
| Add a podcast episode | Put the `.m4a` under `resource/podcasts/` (keep the trailing `S<start>-<end>` hint in the name), append one entry to `podcasts.json`, sync |
| Remove a podcast | Delete entry from `podcasts.json` + the file, sync (API/UI counts update automatically) |
| Re-extract from your own wiki tooling | Regenerate the markdown pages under `resource/wiki/` and sync; nothing else references the old llm-wiki location at runtime |

After syncing against a deployed container: `docker compose up -d --force-recreate backend` (see [deployment.md](deployment.md)).

## Schema reference

| Table | Key fields |
|---|---|
| `lecture` | id = number, slug, title, title_en, unit, unit_en, tags(JSON), excerpt(+_en), summary, transcript(+_en) |
| `concept` | id, slug, name, english_name, category(=first tag), tags, excerpt(+_en), content(+_en) |
| `entity` | id, slug, name, english_name, etype, tags, excerpt(+_en), content(+_en) |
| `relation` | source_type/id ↔ target_type/id, relation_type (`covers`/`mentions`/`related`) |
| `podcast` | id, episode, part, title, file, lecture_ids(JSON) |

API response shapes mirror these columns; `*_en` fields are always returned and the frontend falls back to Chinese when the visitor language has no English value.
