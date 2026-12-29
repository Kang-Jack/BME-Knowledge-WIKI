from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app import crud
from app.database import get_session
from app.schemas import LectureCatalogItem, LectureInsights, LectureRead, LectureSummary

router = APIRouter(prefix="/api/lectures", tags=["lectures"])


@router.get("", response_model=list[LectureCatalogItem])
def read_lectures(session: Session = Depends(get_session)):
    return crud.list_lecture_catalog(session)


@router.get("/toc", response_model=list[LectureSummary])
def read_lectures_toc(session: Session = Depends(get_session)):
    """Lightweight lecture list (no content) for the sidebar table of contents."""
    return crud.list_lecture_toc(session)


@router.get("/{lecture_id}", response_model=LectureRead)
def read_lecture(lecture_id: int, session: Session = Depends(get_session)):
    lecture = crud.get_lecture(session, lecture_id)
    if lecture is None:
        raise HTTPException(status_code=404, detail="Lecture not found")
    data = crud.lecture_to_dict(lecture)
    data["podcasts"] = crud.list_lecture_podcasts(session, lecture.number)
    return data


@router.get("/{lecture_id}/insights", response_model=LectureInsights)
def read_lecture_insights(lecture_id: int, session: Session = Depends(get_session)):
    """Knowledge extracted for one lecture: concepts and entities."""
    if crud.get_lecture(session, lecture_id) is None:
        raise HTTPException(status_code=404, detail="Lecture not found")
    return crud.list_lecture_insights(session, lecture_id)
