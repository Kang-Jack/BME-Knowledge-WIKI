"""Sync the Biomedical-Engineering wiki into the SQLite database.

Usage:
    python scripts/sync.py

Input (canonical source materials bundled with the project under resource/):
    resource/wiki/{sources,concepts,entities}/*.md  ← knowledge pages + per-lecture summaries
    resource/lectures/*.md                          ← original lecture transcripts (Chinese)
    resource/podcasts/*.m4a + resource/podcasts.json ← podcast audio + episode↔lecture manifest

The script fully rebuilds lecture / concept / entity / relation tables.
IDs are deterministic:
    lecture.id  = lecture number (1..25)
    concept.id  = index in slug-sorted order (1..N)
    entity.id   = index in slug-sorted order (1..N)
Relations come from frontmatter `sources` (lecture ↔ knowledge) and
`related` wiki-links (knowledge ↔ knowledge).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = ROOT.parent
sys.path.insert(0, str(ROOT))

from sqlmodel import Session, delete, select  # noqa: E402

from app.database import create_db_and_tables, engine  # noqa: E402
from app.models import Concept, Entity, Lecture, Podcast, Relation  # noqa: E402

WIKI_DIR = PROJECT_ROOT / "resource" / "wiki"
SOURCES_DIR = WIKI_DIR / "sources"
CONCEPTS_DIR = WIKI_DIR / "concepts"
ENTITIES_DIR = WIKI_DIR / "entities"
LECTURES_DIR = PROJECT_ROOT / "resource" / "lectures"
PODCASTS_DIR = PROJECT_ROOT / "resource" / "podcasts"
PODCASTS_MANIFEST = PROJECT_ROOT / "resource" / "podcasts.json"

UNITS: list[tuple[int, int, str]] = [
    (1, 2, "生物医学工程导论"),
    (3, 4, "基因工程"),
    (5, 6, "细胞培养工程"),
    (7, 8, "细胞通讯与免疫学"),
    (9, 12, "生物分子工程"),
    (13, 15, "心血管生理学"),
    (16, 17, "肾脏生理学"),
    (18, 19, "生物力学与骨科"),
    (20, 21, "生物医学影像"),
    (22, 23, "组织工程"),
    (24, 24, "生物医学工程与癌症"),
    (25, 25, "人工器官"),
]

UNIT_EN: dict[str, str] = {
    "生物医学工程导论": "Introduction to Biomedical Engineering",
    "基因工程": "Genetic Engineering",
    "细胞培养工程": "Cell Culture Engineering",
    "细胞通讯与免疫学": "Cell Signaling & Immunology",
    "生物分子工程": "Biomolecular Engineering",
    "心血管生理学": "Cardiovascular Physiology",
    "肾脏生理学": "Renal Physiology",
    "生物力学与骨科": "Biomechanics & Orthopedics",
    "生物医学影像": "Biomedical Imaging",
    "组织工程": "Tissue Engineering",
    "生物医学工程与癌症": "BME & Cancer",
    "人工器官": "Artificial Organs",
}


def unit_for(number: int) -> Optional[str]:
    for start, end, name in UNITS:
        if start <= number <= end:
            return name
    return None


def unit_en_for(name: Optional[str]) -> Optional[str]:
    return UNIT_EN.get(name) if name else None


ENGLISH_SECTION_RE = re.compile(r"^##\s+English\s*$\n?(.*?)(?=^##\s|\Z)", re.MULTILINE | re.DOTALL)


def english_section(body: str) -> str:
    """Markdown inside the `## English` section, or '' when absent."""
    m = ENGLISH_SECTION_RE.search(body)
    return m.group(1).strip() if m else ""


# ---------------------------------------------------------------------------
# Markdown / frontmatter helpers
# ---------------------------------------------------------------------------

FRONTMATTER_RE = re.compile(r"^---\s*\n(.*?)\n---\s*\n?", re.DOTALL)


def parse_frontmatter(raw: str) -> tuple[dict, str]:
    """Split a wiki page into (frontmatter dict, markdown body)."""
    m = FRONTMATTER_RE.match(raw)
    if not m:
        return {}, raw
    meta: dict = {}
    for line in m.group(1).splitlines():
        kv = re.match(r"^(\w+):\s*(.*)$", line.strip())
        if not kv:
            continue
        key, value = kv.group(1), kv.group(2).strip()
        if value.startswith("["):
            try:
                meta[key] = json.loads(value)
            except json.JSONDecodeError:
                meta[key] = re.findall(r'"([^"]*)"|\'([^\']*)\'', value)
                meta[key] = [a or b for a, b in meta[key]]
        else:
            meta[key] = value.strip('"')
    return meta, raw[m.end():]


def strip_h1(body: str) -> str:
    lines = body.splitlines(keepends=True)
    if lines and re.match(r"^#\s+", lines[0]):
        lines = lines[1:]
    return "".join(lines).strip()


def first_paragraph(body: str) -> str:
    """Plain-text excerpt: the first non-heading, non-list paragraph."""
    for block in re.split(r"\n\s*\n", body):
        text = block.strip()
        if not text or text.startswith("#"):
            continue
        text = re.sub(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", r"\1", text)
        text = re.sub(r"[#*`>]", "", text)
        text = re.sub(r"^\s*[-+]\s+", "", text)
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            return text[:160]
    return ""


def normalize_filename(name: str) -> str:
    return re.sub(r"\s+", " ", name.replace(".md", "").replace("_en", "-en")).strip().lower()


def parse_wiki_links(values: list) -> list[str]:
    links = []
    for value in values or []:
        m = re.match(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", str(value))
        links.append(m.group(1) if m else str(value))
    return links


# ---------------------------------------------------------------------------
# Loading
# ---------------------------------------------------------------------------

def load_lectures() -> list[dict]:
    """Parse wiki/sources pages and attach original transcripts."""
    transcripts: dict[str, Path] = {}
    transcripts_en: dict[int, Path] = {}
    by_number: dict[int, Path] = {}
    for path in sorted(LECTURES_DIR.glob("*.md")):
        stem = path.stem
        num = re.match(r"^(\d+)\b", stem)
        if re.search(r"[-_]en$", stem, re.IGNORECASE):
            if num:
                transcripts_en.setdefault(int(num.group(1)), path)
            continue
        transcripts[normalize_filename(stem)] = path
        if num:
            by_number.setdefault(int(num.group(1)), path)

    lectures = []
    for path in sorted(SOURCES_DIR.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        title = str(meta.get("title", path.stem))
        num_match = re.match(r"^(\d+)\.\s*(.*)$", title)
        number = int(num_match.group(1)) if num_match else None
        title_en = num_match.group(2).strip() if num_match else title

        transcript_md: Optional[str] = None
        title_zh: Optional[str] = None
        source_names = [str(s) for s in meta.get("sources", [])]
        candidates = [transcripts.get(normalize_filename(s)) for s in source_names]
        candidates = [c for c in candidates if c]
        if not candidates and number is not None:
            candidates = [by_number[number]] if number in by_number else []
        if candidates:
            transcript_raw = candidates[0].read_text(encoding="utf-8")
            # Some transcripts open with a `# title: "..."` metadata heading
            # before the real Chinese H1; skip it and keep the rest verbatim.
            cleaned_lines = []
            for line in transcript_raw.splitlines():
                if re.match(r'^#\s+title:\s*["“].+["”]\s*$', line.strip()):
                    if title_en == title:
                        inner = re.search(r'["“](.+?)["”]', line)
                        if inner:
                            title_en = re.sub(r"^\d+\.\s*", "", inner.group(1)).strip()
                    continue
                cleaned_lines.append(line)
            transcript_md = "\n".join(cleaned_lines).strip()
            h1 = re.search(r"^#\s+(.+)$", transcript_md, re.MULTILINE)
            if h1:
                title_zh = h1.group(1).strip()

        transcript_en_md: Optional[str] = None
        en_path = transcripts_en.get(number) if number is not None else None
        if en_path:
            en_raw = en_path.read_text(encoding="utf-8")
            en_lines = [
                line for line in en_raw.splitlines()
                if not re.match(r'^#\s+title:\s*["“].+["”]\s*$', line.strip())
            ]
            transcript_en_md = "\n".join(en_lines).strip()

        excerpt_en = first_paragraph(transcript_en_md) if transcript_en_md else None

        lectures.append({
            "id": number,
            "number": number,
            "slug": path.stem,
            "title": title_zh or title_en,
            "title_en": title_en,
            "unit": unit_for(number) if number else None,
            "unit_en": unit_en_for(unit_for(number) if number else None),
            "tags": [str(t) for t in meta.get("tags", [])],
            "excerpt": first_paragraph(body),
            "excerpt_en": excerpt_en,
            "summary": strip_h1(body),
            "transcript": transcript_md,
            "transcript_en": transcript_en_md,
            "source_names": [normalize_filename(s) for s in source_names],
        })
    return lectures


def load_knowledge(directory: Path) -> list[dict]:
    items = []
    for path in sorted(directory.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        source_names = [normalize_filename(str(s)) for s in meta.get("sources", [])]
        section_en = english_section(body)
        items.append({
            "slug": path.stem,
            "name": str(meta.get("title", path.stem)),
            "english_name": str(meta.get("english_name", "")).strip() or None,
            "tags": [str(t) for t in meta.get("tags", [])],
            "related": parse_wiki_links(meta.get("related", [])),
            "excerpt": first_paragraph(body),
            "content": strip_h1(body),
            "excerpt_en": first_paragraph(section_en) if section_en else None,
            "content_en": section_en or None,
            "source_names": source_names,
        })
    return items


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def load_podcasts() -> list[dict]:
    """Read the podcast manifest; keep only entries whose audio file exists."""
    if not PODCASTS_MANIFEST.exists():
        return []
    manifest = json.loads(PODCASTS_MANIFEST.read_text(encoding="utf-8"))
    items = []
    for entry in manifest:
        if not (PODCASTS_DIR / entry["file"]).exists():
            print(f"[WARN] podcast file missing, skipped: {entry['file']}")
            continue
        items.append(entry)
    return items


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    create_db_and_tables()

    lectures = load_lectures()
    concepts = load_knowledge(CONCEPTS_DIR)
    entities = load_knowledge(ENTITIES_DIR)
    podcasts = load_podcasts()

    with Session(engine) as session:
        for model in (Relation, Entity, Concept, Lecture, Podcast):
            session.exec(delete(model))
        session.commit()

        lecture_rows: dict[str, int] = {}
        for item in lectures:
            row = Lecture(
                id=item["id"], number=item["number"], slug=item["slug"],
                title=item["title"], title_en=item["title_en"], unit=item["unit"],
                unit_en=item["unit_en"],
                tags=json.dumps(item["tags"], ensure_ascii=False),
                excerpt=item["excerpt"], excerpt_en=item["excerpt_en"],
                summary=item["summary"],
                transcript=item["transcript"], transcript_en=item["transcript_en"],
            )
            session.add(row)
            for name in item["source_names"]:
                lecture_rows[name] = item["id"]
        session.flush()

        kind_ids: dict[str, dict[str, int]] = {"concept": {}, "entity": {}}
        for kind, items, model in (("concept", concepts, Concept), ("entity", entities, Entity)):
            for index, item in enumerate(items, start=1):
                row_id = index
                if kind == "concept":
                    session.add(Concept(
                        id=row_id, slug=item["slug"], name=item["name"],
                        english_name=item["english_name"],
                        category=item["tags"][0] if item["tags"] else None,
                        tags=json.dumps(item["tags"], ensure_ascii=False),
                        excerpt=item["excerpt"], content=item["content"],
                        excerpt_en=item["excerpt_en"], content_en=item["content_en"],
                    ))
                else:
                    session.add(Entity(
                        id=row_id, slug=item["slug"], name=item["name"],
                        english_name=item["english_name"], etype="实体",
                        tags=json.dumps(item["tags"], ensure_ascii=False),
                        excerpt=item["excerpt"], content=item["content"],
                        excerpt_en=item["excerpt_en"], content_en=item["content_en"],
                    ))
                kind_ids[kind][item["slug"]] = row_id
                kind_ids[kind][item["slug"].lower()] = row_id
        session.flush()

        for entry in podcasts:
            session.add(Podcast(
                episode=entry["episode"], part=entry.get("part", ""),
                title=entry["title"], file=entry["file"],
                lecture_ids=json.dumps(entry["lectures"]),
            ))
        session.flush()

        relations: set[tuple[str, int, str, int, str]] = set()
        type_rank = {"lecture": 0, "concept": 1, "entity": 2}

        def add_relation(src_type: str, src_id: int, tgt_type: str, tgt_id: int, kind: str) -> None:
            if src_type == tgt_type and src_id == tgt_id:
                return
            key = (src_type, src_id, tgt_type, tgt_id, kind)
            mirror = (tgt_type, tgt_id, src_type, src_id, kind)
            if key in relations or mirror in relations:
                return
            relations.add(key)

        unresolved = 0
        for item in concepts:
            lecture_id = next((lecture_rows[n] for n in item["source_names"] if n in lecture_rows), None)
            if lecture_id is not None:
                add_relation("lecture", lecture_id, "concept", kind_ids["concept"][item["slug"]], "covers")
        for item in entities:
            lecture_id = next((lecture_rows[n] for n in item["source_names"] if n in lecture_rows), None)
            if lecture_id is not None:
                add_relation("lecture", lecture_id, "entity", kind_ids["entity"][item["slug"]], "mentions")

        def resolve_link(slug: str) -> Optional[tuple[str, int]]:
            lowered = slug.lower()
            if lowered in kind_ids["concept"]:
                return ("concept", kind_ids["concept"][lowered])
            if lowered in kind_ids["entity"]:
                return ("entity", kind_ids["entity"][lowered])
            return None

        for kind, items in (("concept", concepts), ("entity", entities)):
            for item in items:
                own = resolve_link(item["slug"])
                if own is None:
                    continue
                for target in item["related"]:
                    other = resolve_link(target)
                    if other is None:
                        unresolved += 1
                        continue
                    a, b = (own, other) if type_rank[own[0]] <= type_rank[other[0]] else (other, own)
                    add_relation(a[0], a[1], b[0], b[1], "related")

        for src_type, src_id, tgt_type, tgt_id, kind in sorted(
            relations, key=lambda r: (type_rank[r[0]], r[1], type_rank[r[2]], r[3])
        ):
            session.add(Relation(
                source_type=src_type, source_id=src_id,
                target_type=tgt_type, target_id=tgt_id, relation_type=kind,
            ))
        session.commit()

        print(f"Synced: lectures={len(lectures)} concepts={len(concepts)} "
              f"entities={len(entities)} relations={len(relations)} "
              f"podcasts={len(podcasts)} unresolved_links={unresolved}")
        covered = {n for entry in podcasts for n in entry["lectures"]}
        missing_podcasts = sorted({l["number"] for l in lectures} - covered)
        if missing_podcasts:
            print(f"[INFO] lectures without podcast: {missing_podcasts}")
        missing_en = [l["number"] for l in lectures if not l["transcript_en"]]
        if missing_en:
            print(f"[INFO] lectures without English transcript: {missing_en}")
        missing_ce = [c["slug"] for c in concepts if not c["content_en"]] + \
                     [e["slug"] for e in entities if not e["content_en"]]
        if missing_ce:
            print(f"[WARN] knowledge pages without English section: {missing_ce[:10]}{'...' if len(missing_ce) > 10 else ''}")
        missing = [l["slug"] for l in lectures if not l["transcript"]]
        if missing:
            print(f"[WARN] lectures without transcript: {missing}")


if __name__ == "__main__":
    main()
