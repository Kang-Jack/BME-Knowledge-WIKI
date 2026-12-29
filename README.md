# BME Knowledge WIKI · 生物医学工程知识库站点

[![License: MIT](https://img.shields.io/badge/Code-MIT-yellow.svg)](LICENSE)

**English** | [中文](#中文)

A self-hosted knowledge-base website for *Frontiers of Biomedical Engineering* — the 25-lecture Open Yale course by Prof. W. Mark Saltzman (Yale BENG 100, Spring 2008). It organizes course material into a three-layer model (**Lectures → Concepts → Entities**, 567 relations), and presents it through an interactive **knowledge graph**, bilingual **lecture pages**, a **podcast** section and full-text **search**.

![Stack](https://img.shields.io/badge/stack-FastAPI%20%C2%B7%20SQLModel%20%C2%B7%20SQLite%20%C2%B7%20React%2018%20%C2%B7%20Vite%20%C2%B7%20ECharts-blue)

## Features

| | |
|---|---|
| 📖 **Lectures** | 25 lectures, each with a knowledge overview + full transcript in **Chinese & English** (26 bilingual transcripts bundled), thematic units (12), reading tools (font size, position tracking), prev/next navigation |
| 🕸 **Knowledge graph** | ECharts force graph over 90 concepts / 67 entities / 25 lectures; whole-archive or single-lecture scope, focus/links display modes, node detail panel with direct relations, legend for node shapes & edge types |
| 🎧 **Podcasts** | 13 companion audio episodes (derivative work), auto-linked to the lectures they cover via filename ranges (`S13-15` → lectures 13–15); single-player playlist with seek streaming (HTTP Range) |
| 🔍 **Search** | Cross-type full-text search (titles, English names, body text, tags) with highlighting and deep links into the graph |
| 🌐 **Bilingual UI** | Chinese / English switch for the whole site; every content field has an English counterpart extracted from the source material, with graceful fallback |
| 📱 **Mobile-ready** | Responsive from 360px up; graph supports touch pan & pinch-zoom; safe-area aware layout |

## Screenshots

| Home | Knowledge graph |
|---|---|
| ![Home](doc/snapshot/homepage.png) | ![Knowledge graph](doc/snapshot/KnowledgeGraph.png) |
| **Lecture catalog** | **Lecture detail** |
| ![Lectures](doc/snapshot/lectures.png) | ![Lecture detail](doc/snapshot/lecture-detail.png) |
| **Podcasts** | **Search** |
| ![Podcasts](doc/snapshot/podcasts.png) | ![Search](doc/snapshot/search.png) |

(Chinese UI screenshots: `home.png` / `graph.png` in the same folder.)

## Quick start

```bash
# 1. Backend (Python 3.10+)
cd backend
pip install -e .
python scripts/sync.py                       # build data/app.db from resource/
uvicorn app.main:app --port 8000

# 2. Frontend (Node 20+)
cd frontend
npm install
npm run dev                                  # http://localhost:5173 (proxies /api & /media)
```

Or with Docker:

```bash
docker compose up -d --build                 # site → http://localhost:${WEB_PORT:-8780}
```

See **[doc/getting-started.md](doc/getting-started.md)** and **[doc/deployment.md](doc/deployment.md)** for packaging, cloud deployment (InstaBox / any Linux host / reverse-proxy) and update workflows.

## Project layout

```
backend/            FastAPI app (app/), ETL (scripts/sync.py), Dockerfile, entrypoint.sh
frontend/           React 18 + Vite + TS app (src/), Dockerfile, nginx.conf
resource/           Source material bundled with the repo:
  wiki/               25 lecture summaries + 90 concepts + 67 entities (markdown + YAML frontmatter)
  lectures/           Original lecture transcripts (zh + -en bilingual)
  podcasts/           13 audio episodes (.m4a) + ../podcasts.json episode→lecture manifest
doc/                Installation, image packaging & deployment guides
docker-compose.yml  backend + web (nginx) with bind-mounted resource/ (image stays ~205 MB)
```

## How the knowledge base is built

```
Yale BENG 100 videos & official transcripts (Open Yale Courses)
        │ curated & translated
        ▼
resource/lectures/*.md  +  resource/wiki/{sources,concepts,entities}/*.md
        │ backend/scripts/sync.py  (frontmatter + [[wikilink]] parsing, idempotent)
        ▼
SQLite (lecture / concept / entity / relation / podcast)
        │ read-only REST API (/api/lectures · /api/graph · /api/search · /api/podcasts · /api/stats)
        ▼
React SPA (graph, reading, podcasts, search) + nginx static serving & /media streaming
```

Adding or updating material only requires editing `resource/`, then running `sync.py` (locally) or restarting the backend container (Docker) — no image rebuild needed thanks to the read-only bind mount. Details in **[doc/data-pipeline.md](doc/data-pipeline.md)**.

## Source material & licensing

- **Course content**: all lectures derive from *BENG 100: Frontiers of Biomedical Engineering*, W. Mark Saltzman, Yale University, recorded Spring 2008, published by [Open Yale Courses](https://oyc.yale.edu/biomedical-engineering/beng-100). Most OYC material is licensed **CC BY-NC-SA 3.0** (non-commercial). Lecture-by-lecture links live in the in-app `/references` page; the video source is [this YouTube playlist](https://www.youtube.com/playlist?list=PL27E877E8206F196B).
- **`resource/` transcripts, wiki pages and podcasts** are derivative works of that material and therefore inherit the non-commercial, share-alike conditions.
- **Code in this repository**: [MIT](LICENSE).
- This project is a personal study archive and is **not affiliated with Yale University**.

## API at a glance

| Endpoint | Purpose |
|---|---|
| `GET /api/lectures[/{id}][?…]` | catalog / detail (summary + zh/en transcripts + podcasts) |
| `GET /api/lectures/{id}/insights` | concepts & entities of one lecture |
| `GET /api/graph[?lecture_id=]` | full or per-lecture graph (nodes + typed edges) |
| `GET /api/concepts/{id}` · `/api/entities/{id}` | node detail |
| `GET /api/podcasts` | episodes with covered lectures |
| `GET /api/search?q=` | cross-type search |
| `GET /api/stats` | counts & unit index |

---

# 中文

一个可自托管的生物医学工程课程知识库网站，内容源自耶鲁大学公开课 **BENG 100《Frontiers of Biomedical Engineering》**（W. Mark Saltzman 教授，2008 年春季，25 讲）。项目把课程组织为「**讲义 → 概念 → 实体**」三层知识结构（90 概念 / 67 实体 / 567 条关系），并提供知识图谱、中英双语讲义阅读、配套播客与全站检索。

## 功能一览

- **课程讲义**：25 讲知识摘要 + 中英双语讲义原文，按 12 个主题单元编排；阅读工具（字号、原文位置）与前后讲导航。
- **知识图谱**：ECharts 力导向网络；全图 / 单讲作用域、聚焦-节点 / 聚焦-关系两种显示模式、右侧节点档案与直接关联列表、节点形状与连线类型图例；触控拖拽与双指缩放。
- **配套播客**：13 集中文播客（二次创作），按文件名讲次范围自动关联课程；单播放器 + 节目单，支持 Range 拖动播放。
- **站内搜索**：跨讲义 / 概念 / 实体全文检索，命中高亮，深链到图谱节点或讲义详情。
- **双语界面**：全站中 / EN 切换；数据层的英文字段取自素材，缺失时自动回退中文。
- **移动端**：360px 起全断点适配，safe-area 支持。

## 快速开始

```bash
# 后端（Python 3.10+）
cd backend && pip install -e .
python scripts/sync.py && uvicorn app.main:app --port 8000

# 前端（Node 20+）
cd frontend && npm install && npm run dev   # http://localhost:5173
```

或使用 Docker：`docker compose up -d --build`（站点默认 `http://localhost:8780`，可用 `.env` 中 `WEB_PORT` 覆盖）。

安装、镜像打包、云服务器部署（含 InstaBox 免费档实例流程）与更新方法见 **[`doc/getting-started.md`](doc/getting-started.md)**、**[`doc/deployment.md`](doc/deployment.md)**、**[`doc/data-pipeline.md`](doc/data-pipeline.md)**。

## 项目快照

| 首页 | 知识图谱 |
|---|---|
| ![首页](doc/snapshot/home.png) | ![知识图谱](doc/snapshot/graph.png) |
| **课程目录** | **讲义详情** |
| ![课程目录](doc/snapshot/lectures.png) | ![讲义详情](doc/snapshot/lecture-detail.png) |
| **播客** | **搜索** |
| ![播客](doc/snapshot/podcasts.png) | ![搜索](doc/snapshot/search.png) |

（英文界面截图见同目录 `homepage.png` / `KnowledgeGraph.png`。）

## 素材与许可

- 课程视频与官方逐字稿来自 [Open Yale Courses](https://oyc.yale.edu/biomedical-engineering/beng-100) / [YouTube 播放列表](https://www.youtube.com/playlist?list=PL27E877E8206F196B)，多为 **CC BY-NC-SA 3.0**（非商业、署名、相同方式共享）。
- `resource/` 中的讲义整理、wiki 知识页与播客均为上述内容的衍生作品，沿用其非商业条件。
- 仓库代码采用 **MIT** 许可；本站为个人学习用途，与耶鲁大学无隶属关系。

## 致谢

UI 结构与信息组织方式参考了同架构的公开知识库站点实践；知识抽取基于本地 llm-wiki 管线产出后整理入库。
