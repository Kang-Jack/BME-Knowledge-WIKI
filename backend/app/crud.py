from __future__ import annotations

import json
from typing import Optional
from urllib.parse import quote

from sqlmodel import Session, col, func, or_, select

from app.models import Concept, Entity, Lecture, Podcast, Relation


def decode_tags(value: Optional[str]) -> list[str]:
    if not value:
        return []
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, list) else []
    except json.JSONDecodeError:
        return []


def lecture_to_dict(row: Lecture, *, content: bool = True) -> dict:
    data = {
        "id": row.id,
        "number": row.number,
        "slug": row.slug,
        "title": row.title,
        "title_en": row.title_en,
        "unit": row.unit,
        "unit_en": row.unit_en,
        "tags": decode_tags(row.tags),
        "excerpt": row.excerpt or "",
        "excerpt_en": row.excerpt_en or "",
    }
    if content:
        data.update({
            "summary": row.summary,
            "transcript": row.transcript,
            "transcript_en": row.transcript_en,
            "created_at": row.created_at,
            "updated_at": row.updated_at,
        })
    return data


def concept_to_dict(row: Concept, *, content: bool = True) -> dict:
    data = {
        "id": row.id,
        "slug": row.slug,
        "name": row.name,
        "english_name": row.english_name,
        "category": row.category,
        "tags": decode_tags(row.tags),
        "excerpt": row.excerpt or "",
        "excerpt_en": row.excerpt_en or "",
        "content_en": row.content_en,
    }
    if content:
        data["content"] = row.content
    return data


def entity_to_dict(row: Entity, *, content: bool = True) -> dict:
    data = {
        "id": row.id,
        "slug": row.slug,
        "name": row.name,
        "english_name": row.english_name,
        "etype": row.etype,
        "tags": decode_tags(row.tags),
        "excerpt": row.excerpt or "",
        "excerpt_en": row.excerpt_en or "",
        "content_en": row.content_en,
    }
    if content:
        data["content"] = row.content
    return data


def list_lecture_toc(session: Session) -> list[dict]:
    rows = session.exec(select(Lecture).order_by(Lecture.number)).all()
    return [lecture_to_dict(row, content=False) for row in rows]


def list_lecture_catalog(session: Session) -> list[dict]:
    rows = session.exec(select(Lecture).order_by(Lecture.number)).all()
    return [lecture_to_dict(row, content=False) for row in rows]


def get_lecture(session: Session, lecture_id: int) -> Optional[Lecture]:
    return session.get(Lecture, lecture_id)


def _linked(session: Session, lecture_id: int, model, node_type: str):
    """Concepts/entities directly related to a lecture via relations."""
    ids = {
        row for row in session.exec(
            select(Relation.target_id).where(
                func.lower(Relation.source_type) == "lecture",
                Relation.source_id == lecture_id,
                func.lower(Relation.target_type) == node_type,
            )
        ).all()
    } | {
        row for row in session.exec(
            select(Relation.source_id).where(
                func.lower(Relation.target_type) == "lecture",
                Relation.target_id == lecture_id,
                func.lower(Relation.source_type) == node_type,
            )
        ).all()
    }
    if not ids:
        return []
    rows = session.exec(select(model).where(col(model.id).in_(ids)).order_by(model.id)).all()
    return rows


def list_lecture_insights(session: Session, lecture_id: int) -> dict:
    concepts = _linked(session, lecture_id, Concept, "concept")
    entities = _linked(session, lecture_id, Entity, "entity")
    return {
        "concepts": [concept_to_dict(row) for row in concepts],
        "entities": [entity_to_dict(row) for row in entities],
    }


def list_lecture_podcasts(session: Session, lecture_number: int) -> list[dict]:
    """Podcast episodes whose covered-lecture list includes this lecture."""
    rows = session.exec(select(Podcast).order_by(Podcast.episode, Podcast.part)).all()
    result = []
    for row in rows:
        try:
            numbers = json.loads(row.lecture_ids)
        except json.JSONDecodeError:
            continue
        if lecture_number in numbers:
            result.append({
                "id": row.id,
                "episode": row.episode,
                "part": row.part,
                "title": row.title,
                "url": f"/media/podcasts/{quote(row.file)}",
            })
    return result


def list_podcasts(session: Session) -> list[dict]:
    """All podcast episodes with the lectures each one covers."""
    lecture_rows = session.exec(select(Lecture).order_by(Lecture.number)).all()
    lectures_by_id = {row.id: row for row in lecture_rows}
    rows = session.exec(select(Podcast).order_by(Podcast.episode, Podcast.part)).all()
    result = []
    for row in rows:
        try:
            numbers = json.loads(row.lecture_ids)
        except json.JSONDecodeError:
            numbers = []
        covered = [
            {
                "id": lec.id,
                "number": lec.number,
                "title": lec.title,
                "title_en": lec.title_en,
                "unit": lec.unit,
                "unit_en": lec.unit_en,
            }
            for lec in (lectures_by_id.get(n) for n in numbers)
            if lec is not None
        ]
        result.append({
            "id": row.id,
            "episode": row.episode,
            "part": row.part,
            "title": row.title,
            "url": f"/media/podcasts/{quote(row.file)}",
            "lectures": covered,
        })
    return result


def list_relations(session: Session) -> list[Relation]:
    return list(session.exec(select(Relation).order_by(Relation.id)).all())


def search_all(session: Session, q: str, limit: int = 20) -> dict:
    query = q.strip()
    if not query:
        return {"lectures": [], "concepts": [], "entities": []}

    escaped = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    term = f"%{escaped}%"

    lecture_rows = session.exec(
        select(Lecture).where(or_(
            Lecture.title.ilike(term, escape="\\"),
            col(Lecture.title_en).ilike(term, escape="\\"),
            Lecture.summary.ilike(term, escape="\\"),
            col(Lecture.transcript).ilike(term, escape="\\"),
            col(Lecture.transcript_en).ilike(term, escape="\\"),
        )).order_by(Lecture.number).limit(limit)
    ).all()
    concept_rows = session.exec(
        select(Concept).where(or_(
            Concept.name.ilike(term, escape="\\"),
            col(Concept.english_name).ilike(term, escape="\\"),
            Concept.content.ilike(term, escape="\\"),
            col(Concept.content_en).ilike(term, escape="\\"),
        )).order_by(Concept.id).limit(limit)
    ).all()
    entity_rows = session.exec(
        select(Entity).where(or_(
            Entity.name.ilike(term, escape="\\"),
            col(Entity.english_name).ilike(term, escape="\\"),
            Entity.content.ilike(term, escape="\\"),
            col(Entity.content_en).ilike(term, escape="\\"),
        )).order_by(Entity.id).limit(limit)
    ).all()
    return {
        "lectures": [lecture_to_dict(row, content=False) for row in lecture_rows],
        "concepts": [concept_to_dict(row) for row in concept_rows],
        "entities": [entity_to_dict(row) for row in entity_rows],
    }


def stats(session: Session) -> dict:
    def count(model) -> int:
        return session.exec(select(func.count()).select_from(model)).one()

    units = []
    for row in session.exec(select(Lecture).order_by(Lecture.number)).all():
        if row.unit and not any(u["unit"] == row.unit for u in units):
            units.append({"id": row.id, "number": row.number, "title": row.unit, "title_en": None, "unit": row.unit, "unit_en": row.unit_en})
    return {
        "lectures": count(Lecture),
        "concepts": count(Concept),
        "entities": count(Entity),
        "relations": count(Relation),
        "units": units,
    }
