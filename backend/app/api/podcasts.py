from fastapi import APIRouter, Depends
from sqlmodel import Session

from app import crud
from app.database import get_session
from app.schemas import PodcastRead

router = APIRouter(prefix="/api/podcasts", tags=["podcasts"])


@router.get("", response_model=list[PodcastRead])
def read_podcasts(session: Session = Depends(get_session)):
    """All podcast episodes with covered lectures, ordered by episode."""
    return crud.list_podcasts(session)
