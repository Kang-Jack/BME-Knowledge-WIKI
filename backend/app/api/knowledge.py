from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app import crud
from app.database import get_session
from app.models import Concept, Entity
from app.schemas import ConceptRead, EntityRead

router = APIRouter(tags=["knowledge"])


@router.get("/api/concepts/{concept_id}", response_model=ConceptRead)
def read_concept(concept_id: int, session: Session = Depends(get_session)):
    row = session.get(Concept, concept_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Concept not found")
    return crud.concept_to_dict(row)


@router.get("/api/entities/{entity_id}", response_model=EntityRead)
def read_entity(entity_id: int, session: Session = Depends(get_session)):
    row = session.get(Entity, entity_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    return crud.entity_to_dict(row)
