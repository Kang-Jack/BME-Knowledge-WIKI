"""Export every read-only API response to static JSON for Cloudflare Pages.

Usage (from the backend/ directory, after syncing the database):
    python scripts/sync.py
    python export_static.py [--out ../frontend/public/data]

The exported files mirror the live API responses exactly (same pydantic
schemas), so the frontend only changes where it fetches from when built
with VITE_STATIC=1. Search is handled client-side over search-index.json.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from pydantic import TypeAdapter  # noqa: E402
from sqlmodel import Session, select  # noqa: E402

from app import crud  # noqa: E402
from app.api.graph import read_graph  # noqa: E402
from app.database import create_db_and_tables, engine  # noqa: E402
from app.models import Concept, Entity, Lecture  # noqa: E402
from app.schemas import (  # noqa: E402
    ConceptRead,
    EntityRead,
    LectureCatalogItem,
    LectureInsights,
    LectureRead,
    LectureSummary,
    PodcastRead,
    Stats,
)

MAX_FILE_BYTES = 25 * 1024 * 1024  # Cloudflare Pages per-file limit (25 MiB)
MAX_FILES = 20_000  # Cloudflare Pages per-deployment file limit


def dump(out_dir: Path, name: str, adapter: TypeAdapter, value) -> None:
    data = adapter.dump_python(adapter.validate_python(value), mode="json")
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (out_dir / name).write_text(text, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out",
        default=str(ROOT.parent / "frontend" / "public" / "data"),
        help="output directory for the JSON files",
    )
    args = parser.parse_args()
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("*.json"):
        stale.unlink()

    create_db_and_tables()
    with Session(engine) as session:
        lectures = session.exec(select(Lecture).order_by(Lecture.number)).all()
        if not lectures:
            print("ERROR: no lectures in database; run scripts/sync.py first", file=sys.stderr)
            return 1
        concepts = session.exec(select(Concept).order_by(Concept.id)).all()
        entities = session.exec(select(Entity).order_by(Entity.id)).all()

        dump(out_dir, "lectures-toc.json", TypeAdapter(list[LectureSummary]),
             crud.list_lecture_toc(session))
        dump(out_dir, "lectures.json", TypeAdapter(list[LectureCatalogItem]),
             crud.list_lecture_catalog(session))
        dump(out_dir, "podcasts.json", TypeAdapter(list[PodcastRead]),
             crud.list_podcasts(session))
        dump(out_dir, "stats.json", TypeAdapter(Stats), crud.stats(session))
        # lecture_id=None must be explicit: the route default is a FastAPI
        # Query object, which only resolves inside a request.
        full_graph = read_graph(lecture_id=None, session=session)
        dump(out_dir, "graph.json", TypeAdapter(type(full_graph)), full_graph)

        for lecture in lectures:
            data = crud.lecture_to_dict(lecture)
            data["podcasts"] = crud.list_lecture_podcasts(session, lecture.number)
            dump(out_dir, f"lecture-{lecture.id}.json", TypeAdapter(LectureRead), data)
            dump(out_dir, f"lecture-{lecture.id}-insights.json",
                 TypeAdapter(LectureInsights),
                 crud.list_lecture_insights(session, lecture.id))
            graph = read_graph(lecture_id=lecture.id, session=session)
            dump(out_dir, f"graph-{lecture.id}.json", TypeAdapter(type(graph)), graph)

        for concept in concepts:
            dump(out_dir, f"concept-{concept.id}.json", TypeAdapter(ConceptRead),
                 crud.concept_to_dict(concept))
        for entity in entities:
            dump(out_dir, f"entity-{entity.id}.json", TypeAdapter(EntityRead),
                 crud.entity_to_dict(entity))

        # Client-side search index: fields mirror crud.search_all's matching
        # columns; `item` is the exact object the API would return.
        index = []
        for lecture in lectures:
            index.append({
                "kind": "lecture",
                "title": lecture.title,
                "title_en": lecture.title_en or "",
                "text": "\n".join(filter(None, [
                    lecture.summary, lecture.transcript, lecture.transcript_en])),
                "item": TypeAdapter(LectureCatalogItem).dump_python(
                    TypeAdapter(LectureCatalogItem).validate_python(
                        crud.lecture_to_dict(lecture, content=False)), mode="json"),
            })
        for concept in concepts:
            index.append({
                "kind": "concept",
                "title": concept.name,
                "title_en": concept.english_name or "",
                "text": "\n".join(filter(None, [concept.content, concept.content_en])),
                "item": TypeAdapter(ConceptRead).dump_python(
                    TypeAdapter(ConceptRead).validate_python(
                        crud.concept_to_dict(concept)), mode="json"),
            })
        for entity in entities:
            index.append({
                "kind": "entity",
                "title": entity.name,
                "title_en": entity.english_name or "",
                "text": "\n".join(filter(None, [entity.content, entity.content_en])),
                "item": TypeAdapter(EntityRead).dump_python(
                    TypeAdapter(EntityRead).validate_python(
                        crud.entity_to_dict(entity)), mode="json"),
            })
        (out_dir / "search-index.json").write_text(
            json.dumps(index, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8")

    files = sorted(out_dir.glob("*.json"))
    total = sum(f.stat().st_size for f in files)
    oversized = [f.name for f in files if f.stat().st_size > MAX_FILE_BYTES]
    print(f"exported {len(files)} files, {total / 1024:.0f} KiB total -> {out_dir}")
    if oversized:
        print(f"ERROR: files over 25 MiB: {oversized}", file=sys.stderr)
        return 1
    if len(files) > MAX_FILES:
        print(f"ERROR: {len(files)} files exceeds Pages limit {MAX_FILES}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
