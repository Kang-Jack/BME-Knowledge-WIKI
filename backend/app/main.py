from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api import graph, knowledge, lectures, podcasts, search, stats
from app.database import create_db_and_tables

create_db_and_tables()

app = FastAPI(title="BME Knowledge Base API")

# Podcast audio: canonical files live under the project's resource/ directory.
_PODCAST_DIR = Path(__file__).resolve().parents[2] / "resource" / "podcasts"
if _PODCAST_DIR.exists():
    app.mount("/media/podcasts", StaticFiles(directory=_PODCAST_DIR), name="podcasts")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(lectures.router)
app.include_router(podcasts.router)
app.include_router(knowledge.router)
app.include_router(graph.router)
app.include_router(search.router)
app.include_router(stats.router)


@app.get("/health")
def health():
    return {"status": "ok"}
