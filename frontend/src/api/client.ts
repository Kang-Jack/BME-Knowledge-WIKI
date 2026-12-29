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

export const api = {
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
