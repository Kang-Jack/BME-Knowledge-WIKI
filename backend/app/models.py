from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class TimestampMixin(SQLModel):
    created_at: datetime = Field(default_factory=utc_now, nullable=False)
    updated_at: datetime = Field(default_factory=utc_now, nullable=False)


class Lecture(TimestampMixin, table=True):
    """One course lecture, built from the wiki source page + original transcript."""

    id: Optional[int] = Field(default=None, primary_key=True)  # lecture number 1..25
    number: int
    slug: str = Field(index=True)
    title: str                 # Chinese title from the original lecture H1
    title_en: Optional[str] = None
    unit: Optional[str] = None  # thematic unit, e.g. 心血管生理学
    unit_en: Optional[str] = None
    tags: Optional[str] = None  # JSON array
    excerpt: Optional[str] = None
    excerpt_en: Optional[str] = None  # first paragraph of the English transcript
    summary: str                # markdown body of the wiki source page
    transcript: Optional[str] = None  # markdown of the original lecture notes
    transcript_en: Optional[str] = None  # English lecture transcript (-en.md)


class Concept(TimestampMixin, table=True):
    """A knowledge concept extracted into wiki/concepts/."""

    id: Optional[int] = Field(default=None, primary_key=True)
    slug: str = Field(index=True)
    name: str
    english_name: Optional[str] = None
    category: Optional[str] = None  # first tag
    tags: Optional[str] = None      # JSON array
    excerpt: Optional[str] = None
    content: str
    excerpt_en: Optional[str] = None  # first paragraph of the `## English` section
    content_en: Optional[str] = None


class Entity(TimestampMixin, table=True):
    """A concrete entity (person / anatomy / device / drug ...) from wiki/entities/."""

    id: Optional[int] = Field(default=None, primary_key=True)
    slug: str = Field(index=True)
    name: str
    english_name: Optional[str] = None
    etype: str = "实体"
    tags: Optional[str] = None  # JSON array
    excerpt: Optional[str] = None
    content: str
    excerpt_en: Optional[str] = None
    content_en: Optional[str] = None


class Podcast(TimestampMixin, table=True):
    """A podcast episode from 生物工程播客, linked to covered lecture numbers."""

    id: Optional[int] = Field(default=None, primary_key=True)
    episode: int
    part: str = ""            # "" | "a" | "b" for split episodes
    title: str
    file: str                 # filename under resource/podcasts
    lecture_ids: str          # JSON array of lecture numbers


class Relation(TimestampMixin, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    source_type: str  # lecture | concept | entity
    source_id: int
    target_type: str
    target_id: int
    relation_type: str  # covers | mentions | related
