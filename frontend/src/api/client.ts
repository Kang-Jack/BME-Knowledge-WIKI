import type {
  Concept,
  Entity,
  Graph,
  Lecture,
  LectureCatalogItem,
  LectureInsights,
  LectureSummary,
  PodcastEpisode,
  SearchResults,
  Stats,
} from "../types";

// Empty by default: same-origin deployment (nginx/docker) proxies /api and /media
// to the backend. Vite dev server provides the same proxy locally.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

// Static deployment (Cloudflare Pages): built with VITE_STATIC=1, every API
// response is pre-exported to /data/*.json by backend/export_static.py and
// search runs client-side over /data/search-index.json. No backend needed.
const STATIC = import.meta.env.VITE_STATIC === "1";

/** Absolute URL for backend-served media (podcast audio). */
export const mediaUrl = (path: string) => `${API_BASE_URL}${path}`;

export class ApiError extends Error {
  constructor(public readonly status: number) {
    super(`API request failed: ${status}`);
    this.name = "ApiError";
  }
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return response.json();
}

interface SearchIndexEntry {
  kind: "lecture" | "concept" | "entity";
  title: string;
  title_en: string;
  text: string;
  item: LectureCatalogItem | Concept | Entity;
}

let searchIndexPromise: Promise<SearchIndexEntry[]> | null = null;

function loadSearchIndex(): Promise<SearchIndexEntry[]> {
  if (!searchIndexPromise) {
    searchIndexPromise = getJson<SearchIndexEntry[]>("/data/search-index.json");
  }
  return searchIndexPromise;
}

/** Client-side equivalent of GET /api/search (substring match, title-weighted). */
async function staticSearch(q: string, limit = 20): Promise<SearchResults> {
  const query = q.trim().toLowerCase();
  const empty: SearchResults = { lectures: [], concepts: [], entities: [] };
  if (!query) return empty;
  const index = await loadSearchIndex();
  const scored = index
    .map((entry) => {
      const titleHit =
        entry.title.toLowerCase().includes(query) ||
        entry.title_en.toLowerCase().includes(query);
      const textHit = entry.text.toLowerCase().includes(query);
      const score = (titleHit ? 2 : 0) + (textHit ? 1 : 0);
      return { entry, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
  const results: SearchResults = { lectures: [], concepts: [], entities: [] };
  for (const { entry } of scored) {
    if (entry.kind === "lecture" && results.lectures.length < limit) {
      results.lectures.push(entry.item as LectureCatalogItem);
    } else if (entry.kind === "concept" && results.concepts.length < limit) {
      results.concepts.push(entry.item as Concept);
    } else if (entry.kind === "entity" && results.entities.length < limit) {
      results.entities.push(entry.item as Entity);
    }
  }
  return results;
}

export const api = STATIC
  ? {
      lectureToc: () => getJson<LectureSummary[]>("/data/lectures-toc.json"),
      lectureCatalog: () => getJson<LectureCatalogItem[]>("/data/lectures.json"),
      lecture: (id: number) => getJson<Lecture>(`/data/lecture-${id}.json`),
      lectureInsights: (id: number) =>
        getJson<LectureInsights>(`/data/lecture-${id}-insights.json`),

      graph: (lectureId?: number) =>
        getJson<Graph>(lectureId === undefined ? "/data/graph.json" : `/data/graph-${lectureId}.json`),

      concept: (id: number) => getJson<Concept>(`/data/concept-${id}.json`),
      entity: (id: number) => getJson<Entity>(`/data/entity-${id}.json`),
      podcasts: () => getJson<PodcastEpisode[]>("/data/podcasts.json"),
      search: (q: string) => staticSearch(q),
      stats: () => getJson<Stats>("/data/stats.json"),
    }
  : {
      lectureToc: () => getJson<LectureSummary[]>("/api/lectures/toc"),
      lectureCatalog: () => getJson<LectureCatalogItem[]>("/api/lectures"),
      lecture: (id: number) => getJson<Lecture>(`/api/lectures/${id}`),
      lectureInsights: (id: number) => getJson<LectureInsights>(`/api/lectures/${id}/insights`),

      graph: (lectureId?: number) =>
        getJson<Graph>(lectureId === undefined ? "/api/graph" : `/api/graph?lecture_id=${lectureId}`),

      concept: (id: number) => getJson<Concept>(`/api/concepts/${id}`),
      entity: (id: number) => getJson<Entity>(`/api/entities/${id}`),
      podcasts: () => getJson<PodcastEpisode[]>("/api/podcasts"),
      search: (q: string) => getJson<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`),
      stats: () => getJson<Stats>("/api/stats"),
    };
