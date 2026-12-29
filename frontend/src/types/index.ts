export type LectureSummary = {
  id: number;
  number: number;
  title: string;
  title_en?: string | null;
  unit?: string | null;
  unit_en?: string | null;
};

export type LectureCatalogItem = LectureSummary & {
  excerpt: string;
  excerpt_en?: string;
  tags: string[];
};

export type Podcast = {
  id: number;
  episode: number;
  part: string;
  title: string;
  url: string;
};

export type PodcastEpisode = Podcast & {
  lectures: LectureSummary[];
};

export type Lecture = LectureCatalogItem & {
  slug: string;
  summary: string;
  transcript?: string | null;
  transcript_en?: string | null;
  podcasts: Podcast[];
  created_at: string;
  updated_at: string;
};

export type Concept = {
  id: number;
  slug: string;
  name: string;
  english_name?: string | null;
  category?: string | null;
  tags: string[];
  excerpt?: string | null;
  excerpt_en?: string | null;
  content: string;
  content_en?: string | null;
};

export type Entity = {
  id: number;
  slug: string;
  name: string;
  english_name?: string | null;
  etype: string;
  tags: string[];
  excerpt?: string | null;
  excerpt_en?: string | null;
  content: string;
  content_en?: string | null;
};

export type LectureInsights = {
  concepts: Concept[];
  entities: Entity[];
};

export type GraphNode = {
  id: string;
  name: string;
  name_en?: string | null;
  type: string;
  raw_id: number;
  category: number;
};

export type GraphEdge = {
  source: string;
  target: string;
  relation_type: string;
};

export type Graph = { nodes: GraphNode[]; edges: GraphEdge[] };

export type SearchResults = {
  lectures: LectureCatalogItem[];
  concepts: Concept[];
  entities: Entity[];
};

export type Stats = {
  lectures: number;
  concepts: number;
  entities: number;
  relations: number;
  units: LectureSummary[];
};
