from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, col, select

from app import crud
from app.database import MAX_SQLITE_INTEGER, get_session
from app.models import Concept, Entity, Lecture, Relation
from app.schemas import GraphEdge, GraphNode, GraphRead

router = APIRouter(prefix="/api/graph", tags=["graph"])

CATEGORIES = {"lecture": 0, "concept": 1, "entity": 2}


def node_id(node_type: str, raw_id: int) -> str:
    return f"{node_type}:{raw_id}"


@router.get("", response_model=GraphRead)
def read_graph(
    lecture_id: Optional[int] = Query(default=None, ge=0, le=MAX_SQLITE_INTEGER),
    session: Session = Depends(get_session),
):
    if lecture_id is not None:
        return _lecture_graph(session, lecture_id)
    return _full_graph(session)


def _full_graph(session: Session) -> GraphRead:
    return _build_graph(session, crud.list_relations(session))


def _lecture_graph(session: Session, lecture_id: int) -> GraphRead:
    """A lecture, its knowledge, and every directly related node."""
    if session.get(Lecture, lecture_id) is None:
        raise HTTPException(status_code=404, detail="Lecture not found")
    primary = {("lecture", lecture_id)}
    primary.update(("concept", raw_id) for raw_id in _linked_ids(session, lecture_id, Concept, "concept"))
    primary.update(("entity", raw_id) for raw_id in _linked_ids(session, lecture_id, Entity, "entity"))

    relations = []
    for relation in crud.list_relations(session):
        src = (relation.source_type, relation.source_id)
        tgt = (relation.target_type, relation.target_id)
        if src in primary or tgt in primary:
            relations.append(relation)
            primary.add(src)
            primary.add(tgt)
    return _build_graph(session, relations, primary)


def _linked_ids(session: Session, lecture_id: int, model, node_type: str) -> list[int]:
    rows = session.exec(
        select(Relation).where(
            col(Relation.source_type) == "lecture",
            Relation.source_id == lecture_id,
            col(Relation.target_type) == node_type,
        )
    ).all()
    return [r.target_id for r in rows]


def _build_graph(
    session: Session,
    relations: list,
    selected: Optional[set[tuple[str, int]]] = None,
) -> GraphRead:
    nodes: dict[str, GraphNode] = {}
    node_models = [
        (Lecture, Lecture.title, Lecture.title_en, "lecture"),
        (Concept, Concept.name, Concept.english_name, "concept"),
        (Entity, Entity.name, Entity.english_name, "entity"),
    ]
    for model, name_column, name_en_column, node_type in node_models:
        statement = select(model.id, name_column, name_en_column).order_by(model.id)
        if selected is not None:
            raw_ids = {raw_id for kind, raw_id in selected if kind == node_type}
            if not raw_ids:
                continue
            statement = statement.where(col(model.id).in_(raw_ids))
        for raw_id, name, name_en in session.exec(statement).all():
            key = node_id(node_type, raw_id)
            nodes[key] = GraphNode(
                id=key, name=name, name_en=name_en, type=node_type, raw_id=raw_id,
                category=CATEGORIES[node_type],
            )

    edges = [
        GraphEdge(
            source=node_id(relation.source_type, relation.source_id),
            target=node_id(relation.target_type, relation.target_id),
            relation_type=relation.relation_type,
        )
        for relation in relations
        if node_id(relation.source_type, relation.source_id) in nodes
        and node_id(relation.target_type, relation.target_id) in nodes
    ]
    return GraphRead(nodes=list(nodes.values()), edges=edges)
