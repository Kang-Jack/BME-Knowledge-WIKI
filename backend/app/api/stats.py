from fastapi import APIRouter, Depends
from sqlmodel import Session

from app import crud
from app.database import get_session
from app.schemas import Stats

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("", response_model=Stats)
def read_stats(session: Session = Depends(get_session)):
    return crud.stats(session)
