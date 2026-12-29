from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class LectureSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: int
    title: str
    title_en: Optional[str] = None
    unit: Optional[str] = None
    unit_en: Optional[str] = None


class LectureCatalogItem(LectureSummary):
    excerpt: str = ""
    excerpt_en: str = ""
    tags: list[str] = []


class LectureRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: int
    slug: str
    title: str
    title_en: Optional[str] = None
    unit: Optional[str] = None
    unit_en: Optional[str] = None
    tags: list[str] = []
    excerpt: Optional[str] = None
    excerpt_en: Optional[str] = None
    summary: str
    transcript: Optional[str] = None
    transcript_en: Optional[str] = None
    podcasts: list["PodcastItem"] = []
    created_at: datetime
    updated_at: datetime


class PodcastItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    episode: int
    part: str = ""
    title: str
    url: str


class ConceptRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    english_name: Optional[str] = None
    category: Optional[str] = None
    tags: list[str] = []
    excerpt: Optional[str] = None
    content: str
    excerpt_en: Optional[str] = None
    content_en: Optional[str] = None


class EntityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    english_name: Optional[str] = None
    etype: str
    tags: list[str] = []
    excerpt: Optional[str] = None
    content: str
    excerpt_en: Optional[str] = None
    content_en: Optional[str] = None


class PodcastLectureRef(BaseModel):
    id: int
    number: int
    title: str
    title_en: Optional[str] = None
    unit: Optional[str] = None
    unit_en: Optional[str] = None


class PodcastRead(BaseModel):
    id: int
    episode: int
    part: str = ""
    title: str
    url: str
    lectures: list[PodcastLectureRef] = []


class LectureInsights(BaseModel):
    concepts: list[ConceptRead]
    entities: list[EntityRead]


class GraphNode(BaseModel):
    id: str
    name: str
    name_en: Optional[str] = None
    type: str
    raw_id: int
    category: int


class GraphEdge(BaseModel):
    source: str
    target: str
    relation_type: str


class GraphRead(BaseModel):
    nodes: list[GraphNode]
    edges: list[GraphEdge]


class SearchResults(BaseModel):
    lectures: list[LectureCatalogItem]
    concepts: list[ConceptRead]
    entities: list[EntityRead]


class Stats(BaseModel):
    lectures: int
    concepts: int
    entities: int
    relations: int
    units: list[LectureSummary]
