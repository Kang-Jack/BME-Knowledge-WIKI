import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "zh" | "en";

const STORAGE_KEY = "bme-l…e";

type Entry = { zh: string; en: string };

const messages: Record<string, Entry> = {
  // ── App shell ──────────────────────────────────────
  "nav.group.read": { zh: "阅读与发现", en: "Read & Discover" },
  "nav.group.explore": { zh: "探索知识网络", en: "Knowledge Network" },
  "nav.home": { zh: "导读", en: "Home" },
  "nav.lectures": { zh: "课程讲义", en: "Lectures" },
  "nav.podcasts": { zh: "生物工程播客", en: "Podcasts" },
  "nav.graph": { zh: "知识图谱", en: "Knowledge Graph" },
  "nav.search": { zh: "搜索", en: "Search" },
  "nav.references": { zh: "来源说明", en: "References" },
  "nav.group.about": { zh: "关于", en: "About" },

  // ── References page ────────────────────────────────
  "rp.eyebrow": { zh: "来源与版权 / REFERENCES & CREDITS", en: "References & Credits" },
  "rp.title": { zh: "课程来源说明", en: "Where the Content Comes From" },
  "rp.intro": {
    zh: "本知识库全部内容源自耶鲁大学公开课程 BENG 100《Frontiers of Biomedical Engineering》（W. Mark Saltzman 教授，2008 年春季录制，Open Yale Courses 发布）。下表逐讲列出官方视频与文字稿入口；本站讲义、图谱与播客均为在其基础上的整理与二次创作。",
    en: "Everything in this archive derives from Yale's Open Yale Course BENG 100 “Frontiers of Biomedical Engineering” (Prof. W. Mark Saltzman, recorded Spring 2008). The table below links every lecture to its official video and transcript; the lectures, graph and podcasts here are organized derivatives of that source.",
  },
  "rp.srcCourse": { zh: "原始课程", en: "Source course" },
  "rp.institution": { zh: "机构 / 课程号", en: "Institution / course" },
  "rp.institutionValue": { zh: "耶鲁大学 · BENG 100", en: "Yale University · BENG 100" },
  "rp.instructor": { zh: "主讲", en: "Instructor" },
  "rp.instructorValue": { zh: "W. Mark Saltzman 教授（耶鲁化学与生物医学工程 Goizueta Foundation 讲席）", en: "Prof. W. Mark Saltzman, Goizueta Foundation Professor of Chemical & Biomedical Engineering, Yale" },
  "rp.recorded": { zh: "录制 / 发布", en: "Recorded / published" },
  "rp.recordedValue": { zh: "2008 年春季 · Open Yale Courses", en: "Spring 2008 · Open Yale Courses" },
  "rp.license": { zh: "许可协议", en: "License" },
  "rp.licenseValue": { zh: "Open Yale Courses 讲义与逐字稿采用 Creative Commons BY-NC-SA 3.0 许可，第三方素材除外；详见 OYC 使用条款。", en: "Most OYC lectures and transcripts are licensed under Creative Commons BY-NC-SA 3.0 (third-party content excluded); see the OYC Terms of Use." },
  "rp.links": { zh: "官方入口", en: "Official links" },
  "rp.linkPlaylist": { zh: "YouTube 完整播放列表（25 讲视频）", en: "Full YouTube playlist (25 lecture videos)" },
  "rp.linkOyc": { zh: "Open Yale Courses 课程页（视频 + 官方英文逐字稿）", en: "Open Yale Courses course page (videos + official transcripts)" },
  "rp.linkYale": { zh: "Yale Online 课程介绍页", en: "Yale Online course page" },
  "rp.linkTerms": { zh: "OYC 使用条款", en: "OYC Terms of Use" },
  "rp.tableTitle": { zh: "逐讲来源对照", en: "Lecture-by-Lecture Sources" },
  "rp.tableSub": { zh: "每讲对应 OYC 官方页面与播放列表视频", en: "Each lecture maps to its OYC page and playlist video" },
  "rp.colLecture": { zh: "讲次", en: "Lecture" },
  "rp.colTitle": { zh: "标题", en: "Title" },
  "rp.colOfficial": { zh: "官方页面", en: "Official page" },
  "rp.colPlaylist": { zh: "视频", en: "Video" },
  "rp.oycLink": { zh: "OYC 第 {n} 讲", en: "OYC Lecture {n}" },
  "rp.playlistNote": { zh: "按标题在列表中定位", en: "find by title in playlist" },
  "rp.pipelineTitle": { zh: "本站内容的加工链条", en: "How this archive was built" },
  "rp.disclaimer": { zh: "本站为个人学习用途的知识整理，与耶鲁大学无隶属关系；课程名称、视频与逐字稿版权归耶鲁大学及原权利人所有。", en: "This is a personal study archive, unaffiliated with Yale University. Course names, videos and transcripts remain © Yale University and respective owners." },
  "rp.backLecture": { zh: "阅读本站讲义", en: "Read our lecture" },
  "shell.skip": { zh: "跳到主要内容", en: "Skip to main content" },
  "shell.loading": { zh: "正在打开档案…", en: "Opening the archive…" },
  "shell.crumb": { zh: "BME 知识库", en: "BME Archive" },
  "shell.workbench": { zh: "知识档案工作台", en: "Knowledge Workspace" },
  "shell.topsearch": { zh: "搜索讲义、概念与实体", en: "Search lectures, concepts & entities" },
  "shell.footerLine": { zh: "以讲义为起点<br/>在关联中理解", en: "Start with lectures<br/>understand through links" },
  "shell.edition": { zh: "二十五讲 · 数字学习档案", en: "25 Lectures · Digital Study Archive" },
  "shell.notFound.title": { zh: "这份档案暂未找到", en: "Page not found" },
  "shell.notFound.desc": { zh: "页面地址可能已变更，请返回导读继续探索。", en: "This address may have changed. Return home to keep exploring." },
  "shell.notFound.back": { zh: "返回导读", en: "Back home" },
  "shell.titleSuffix": { zh: " · BME 知识库", en: " · BME Knowledge Base" },

  // ── Graph view ─────────────────────────────────────
  "graph.cat.lecture": { zh: "课程", en: "Lecture" },
  "graph.cat.concept": { zh: "概念", en: "Concept" },
  "graph.cat.entity": { zh: "实体", en: "Entity" },
  "graph.legend.lines": { zh: "连线", en: "Edges" },
  "graph.legend.covers": { zh: "讲解", en: "Covers" },
  "graph.legend.mentions": { zh: "提及", en: "Mentions" },
  "graph.legend.related": { zh: "相关", en: "Related" },
  "graph.legend.hint": { zh: "顶部图例可开关类别", en: "Toggle categories via the top legend" },

  // ── TOC / catalog shared ───────────────────────────
  "toc.title": { zh: "课程目录", en: "Lecture Index" },
  "toc.collapse": { zh: "收起", en: "Collapse" },
  "toc.expand": { zh: "展开", en: "Expand" },
  "toc.loading": { zh: "正在读取目录…", en: "Loading index…" },
  "toc.failed": { zh: "目录暂未载入", en: "Index unavailable" },
  "toc.retry": { zh: "重新加载", en: "Reload" },
  "toc.empty": { zh: "暂无课程目录", en: "No lectures yet" },
  "toc.other": { zh: "其他", en: "Other" },

  // ── Insights panel ─────────────────────────────────
  "insights.eyebrow": { zh: "延伸阅读 · READING NOTES", en: "Reading Notes" },
  "insights.title": { zh: "本篇知识", en: "Knowledge of This Lecture" },
  "insights.sub": { zh: "从概念与实体，继续探索讲义中的联系", en: "Continue exploring via concepts and entities" },
  "insights.graphLink": { zh: "本篇图谱", en: "Lecture Graph" },
  "insights.tabConcepts": { zh: "核心概念", en: "Key Concepts" },
  "insights.tabEntities": { zh: "涉及实体", en: "Entities" },
  "insights.conceptNote": { zh: "本讲提炼的关键概念，展开可回到图谱查看关联", en: "Key concepts distilled from this lecture; open them in the graph to see links" },
  "insights.entityNote": { zh: "人物、机构、组织与工具，在图谱中查看它们的位置", en: "People, institutions and tools — find them in the graph" },
  "insights.entitiesLabel": { zh: "实体", en: "Entities" },
  "insights.locate": { zh: "图谱定位", en: "Locate in graph" },
  "insights.locateAria": { zh: "在图谱中定位：", en: "Locate in graph: " },
  "insights.exploreAria": { zh: "在图谱中探索：", en: "Explore in graph: " },
  "insights.sourceNote": { zh: "以上为知识库结构化结果，请以讲义原文为准。", en: "Structured knowledge-base output; the original transcript prevails." },

  // ── Reading toolbar ────────────────────────────────
  "toolbar.label": { zh: "阅读工具", en: "Reading tools" },
  "toolbar.backCatalog": { zh: "返回文章目录", en: "Back to index" },
  "toolbar.fontGroup": { zh: "正文字号", en: "Text size" },
  "toolbar.font": { zh: "字号", en: "Size" },
  "toolbar.fontSmaller": { zh: "减小正文字号", en: "Decrease text size" },
  "toolbar.fontBigger": { zh: "增大正文字号", en: "Increase text size" },
  "toolbar.fontCurrent": { zh: "当前字号", en: "Current text size" },
  "toolbar.position": { zh: "原文位置", en: "Reading position" },
  "toolbar.positionText": { zh: "原文位置 ", en: "Reading position " },

  // ── Lecture page ───────────────────────────────────
  "lec.eyebrow": { zh: "课程讲义 / BIOMEDICAL ENGINEERING LECTURES", en: "Biomedical Engineering Lectures" },
  "lec.catalogTitle": { zh: "课程目录", en: "Course Catalog" },
  "lec.catalogIntro": { zh: "从工程视角理解生命，循着二十五讲回到知识原文。", en: "Understanding life from an engineer's eye — 25 lectures back to the source text." },
  "lec.countUnit": { zh: "讲课程 · {n} 个单元", en: "lectures · {n} units" },
  "lec.countUnitLoading": { zh: "讲课程 · — 个单元", en: "lectures · — units" },
  "lec.filterAll": { zh: "全部讲次", en: "All lectures" },
  "lec.filterGroup": { zh: "按主题单元筛选", en: "Filter by thematic unit" },
  "lec.noteHint": { zh: "标题包含 ", en: "Titles containing " },
  "lec.noteDefault": { zh: "按主题单元进入，从摘要读入原文", en: "Browse by unit; read from summary into the transcript" },
  "lec.noteAll": { zh: "全部讲次", en: "All lectures" },
  "lec.noteCount": { zh: "共 ", en: "total " },
  "lec.readAria": { zh: "阅读：第{n}讲 ", en: "Read: Lecture {n} " },
  "lec.excerptPending": { zh: "摘要尚待整理", en: "Summary pending" },
  "lec.emptyQuery": { zh: "没有找到相符的标题", en: "No matching titles" },
  "lec.emptyQueryHint": { zh: "试试更短的关键词，或切换单元继续查找。", en: "Try a shorter keyword or switch units." },
  "lec.emptyUnit": { zh: "本单元暂无讲义", en: "No lectures in this unit" },
  "lec.emptyUnitHint": { zh: "可以切换到其他单元，继续浏览。", en: "Switch to another unit to continue." },
  "lec.emptyArchive": { zh: "课程档案尚待整理", en: "Catalog not populated yet" },
  "lec.emptyArchiveHint": { zh: "暂未收录讲义，请先运行数据同步。", en: "No lectures indexed yet — run the data sync first." },
  "lec.viewAll": { zh: "查看全部讲次", en: "View all lectures" },
  "lec.lectureOf": { zh: "第 {n} 讲", en: "Lecture {n}" },
  "lec.opening": { zh: "正在打开讲义", en: "Opening lecture" },
  "lec.openingHint": { zh: "请稍候，课程内容即将呈现。", en: "Please wait — the lecture is loading." },
  "lec.notFound": { zh: "未找到这一讲", en: "Lecture not found" },
  "lec.notFoundDesc": { zh: "这一讲不存在或尚未收录，可以从目录继续阅读。", en: "This lecture does not exist yet; continue from the index." },
  "lec.loadFailed": { zh: "讲义暂时无法加载，请稍后重试。", en: "The lecture could not load; try again shortly." },
  "lec.catalogFailed": { zh: "课程目录暂时无法加载，请稍后重试。", en: "The catalog could not load; try again shortly." },
  "lec.invalidLink": { zh: "链接中的讲次编号无效，请从课程目录重新选择。", en: "Invalid lecture number in link; reselect from the catalog." },
  "lec.browseCatalog": { zh: "浏览课程目录", en: "Browse the catalog" },
  "lec.unavailable": { zh: "讲义暂未载入", en: "Lecture unavailable" },
  "lec.blockPodcasts": { zh: "配套播客", en: "Companion Podcasts" },
  "lec.blockSummary": { zh: "知识摘要", en: "Knowledge Overview" },
  "lec.blockTranscript": { zh: "讲义原文", en: "Lecture Transcript" },
  "lec.blockTranscriptEn": { zh: "讲义原文（EN）", en: "Lecture Transcript" },
  "lec.prev": { zh: "上一讲", en: "Previous" },
  "lec.next": { zh: "下一讲", en: "Next" },
  "lec.navLabel": { zh: "前后讲义", en: "Lecture navigation" },
  "lec.insightsFailed": { zh: "本篇知识暂未载入。", en: "Lecture knowledge not loaded." },
  "lec.insightsRetry": { zh: "重试", en: "Retry" },

  // ── Graph page ─────────────────────────────────────
  "gp.title": { zh: "知识关联图", en: "Knowledge Graph" },
  "gp.hint": { zh: "悬停读名称 · 点击看关联", en: "Hover to read · click to explore" },
  "gp.scope": { zh: "图谱范围", en: "Graph scope" },
  "gp.scopeAll": { zh: "全部知识", en: "Whole archive" },
  "gp.scopeLecture": { zh: "单讲图谱", en: "Single lecture" },
  "gp.focus": { zh: "聚焦本篇", en: "Focus lecture" },
  "gp.mode": { zh: "显示方式", en: "Display" },
  "gp.modeFocus": { zh: "聚焦节点", en: "Focus node" },
  "gp.modeLinks": { zh: "显示关系", en: "Show links" },
  "gp.fullGraph": { zh: "返回全图", en: "Back to full graph" },
  "gp.loading": { zh: "正在读取图谱…", en: "Loading graph…" },
  "gp.loadFailed": { zh: "图谱暂未载入", en: "Graph unavailable" },
  "gp.loadFailedDesc": { zh: "可以稍后重试，或先从单讲图谱开始浏览。", en: "Retry shortly, or start from a single lecture." },
  "gp.retry": { zh: "重新加载", en: "Reload" },
  "gp.startFromLecture": { zh: "从单讲图谱开始", en: "Start from a lecture" },
  "gp.statNodes": { zh: "节点", en: "nodes" },
  "gp.statEdges": { zh: "关系", en: "links" },
  "gp.statVisible": { zh: "可见", en: "shown" },
  "gp.selected": { zh: "当前选中", en: "Selected" },
  "gp.selectPrompt": { zh: "请选择一个节点", en: "Select a node" },
  "gp.record": { zh: "关联档案", en: "Linked record" },
  "gp.relations": { zh: "直接关联", en: "Direct links" },
  "gp.relationsHint": { zh: "选择条目继续探索", en: "Pick an item to continue" },
  "gp.relationRegion": { zh: "的直接关联", en: "'s direct links" },
  "gp.dirFrom": { zh: "来自", en: "from" },
  "gp.dirTo": { zh: "指向", en: "to" },
  "gp.readLecture": { zh: "阅读讲义", en: "Read lecture" },
  "gp.focusGraph": { zh: "聚焦本篇图谱", en: "Focus this lecture" },
  "gp.aria": { zh: "BME 知识库关系图", en: "BME knowledge graph" },
  "gp.unit": { zh: "单元", en: "Unit" },
  "gp.tags": { zh: "标签", en: "Tags" },
  "gp.eyebrow": { zh: "关系档案 · KNOWLEDGE GRAPH", en: "Knowledge Graph" },
  "gp.subtitle": { zh: "循着概念与实体，读懂二十五讲之间的知识脉络", en: "Follow concepts and entities across the 25-lecture network" },
  "gp.nodeHint2": { zh: "点击查看关联 · 拖动探索 · 滚轮缩放", en: "Click to see links · drag to explore · scroll to zoom" },
  "gp.pickNode": { zh: "选择节点", en: "Select node" },
  "gp.pickNodeEmpty": { zh: "请选择节点", en: "Choose a node" },
  "gp.scopeGlobalDesc": { zh: "课程 · 概念 · 实体 全景图谱", en: "Lectures · concepts · entities in one view" },
  "gp.scopeGlobal": { zh: "全局知识网络", en: "Whole network" },
  "gp.scopeCurrentLecture": { zh: "当前讲义", en: "Current lecture" },
  "gp.readingLecture": { zh: "正在读取讲义…", en: "Loading lecture…" },
  "gp.lectureNotFound": { zh: "讲义未找到", en: "Lecture not found" },
  "gp.backGlobal": { zh: "返回全景", en: "Back to full graph" },
  "gp.reselectLecture": { zh: "重新选择讲义", en: "Pick another lecture" },
  "gp.noData": { zh: "暂无知识图谱数据，请先运行后端数据同步。", en: "No graph data yet — run the backend sync first." },
  "gp.loadError": { zh: "知识图谱暂未载入，请稍后重试。", en: "The graph could not load; retry shortly." },
  "gp.badLecture": { zh: "讲次编号无效，请从目录重新选择讲义。", en: "Invalid lecture id; pick one from the index." },
  "gp.badNode": { zh: "节点链接无效，请重新选择图谱节点。", en: "Invalid node link; select a node again." },
  "gp.noRelations": { zh: "该节点暂无直接关联，可选择其他节点继续探索。", en: "This node has no direct links; pick another to continue." },
  "gp.pickToExplore": { zh: "请选择图谱节点查看关联。", en: "Select a node to view its links." },

  // ── Search page ────────────────────────────────────
  "sp.title": { zh: "全局搜索", en: "Search the archive" },
  "sp.placeholder": { zh: "输入关键词，检索课程、概念与实体…", en: "Search lectures, concepts and entities…" },
  "sp.submit": { zh: "搜索", en: "Search" },
  "sp.hint": { zh: "支持课程名、概念名、实体名与正文关键词；点击结果直达档案。", en: "Matches titles, names and body text; click a result to jump straight in." },
  "sp.loading": { zh: "正在检索…", en: "Searching…" },
  "sp.failed": { zh: "搜索暂未可用", en: "Search unavailable" },
  "sp.retry": { zh: "重新搜索", en: "Retry" },
  "sp.noQuery": { zh: "输入关键词后开始检索", en: "Type a keyword to begin" },
  "sp.empty": { zh: "没有找到相关内容", en: "Nothing found" },
  "sp.emptyHint": { zh: "试试更短的关键词。", en: "Try a shorter keyword." },
  "sp.catLectures": { zh: "课程", en: "Lectures" },
  "sp.catConcepts": { zh: "概念", en: "Concepts" },
  "sp.catEntities": { zh: "实体", en: "Entities" },
  "sp.countSuffix": { zh: "条结果", en: "results" },
  "sp.viewGraph": { zh: "图谱定位", en: "Locate in graph" },
  "sp.read": { zh: "阅读", en: "Read" },
  "sp.view": { zh: "查看", en: "View" },
  "sp.eyebrow": { zh: "知识检索", en: "Search" },
  "sp.eyebrowEn": { zh: "/ EXPLORE THE ARCHIVE", en: "/ EXPLORE THE ARCHIVE" },
  "sp.headline": { zh: "从一个关键词，<br/>定位一块知识。", en: "One keyword,<br/>one piece of knowledge." },
  "sp.sub": { zh: "检索课程讲义、概念与实体，让课程的线索彼此相连。", en: "Search lectures, concepts and entities across the course." },
  "sp.inputLabel": { zh: "搜索知识库", en: "Search the archive" },
  "sp.placeholder2": { zh: "输入课程、概念或实体…", en: "Type a lecture, concept or entity…" },
  "sp.clear": { zh: "清除搜索", en: "Clear search" },
  "sp.submit2": { zh: "搜索知识库", en: "Search" },
  "sp.suggest": { zh: "试着搜索", en: "Try searching" },
  "sp.startHeading": { zh: "每一条线索，都是一个起点", en: "Every clue is a starting point" },
  "sp.startSub": { zh: "三种视角 · 同一门课程", en: "Three views · one course" },
  "sp.startExplore": { zh: "开始探索", en: "Start exploring" },
  "sp.footnote": { zh: "以讲义为起点，在概念与实体之间展开学习。", en: "Start with lectures; learn through concepts and entities." },
  "sp.searching": { zh: "正在检索「{q}」", en: "Searching “{q}”" },
  "sp.searchingHint": { zh: "在讲义与知识档案中寻找相关线索…", en: "Looking through lectures and knowledge records…" },
  "sp.errTitle": { zh: "暂时无法完成搜索", en: "Search is unavailable" },
  "sp.errDesc": { zh: "未能连接到知识库，请确认后端服务已启动。", en: "Cannot reach the backend; make sure the API service is running." },
  "sp.resultsTitle": { zh: "「{q}」的检索结果", en: "Results for “{q}”" },
  "sp.found": { zh: "找到 ", en: "Found " },
  "sp.foundSuffix": { zh: " 条相关内容", en: " matches" },
  "sp.filterGroup": { zh: "按内容类型筛选", en: "Filter by type" },
  "sp.filterAll": { zh: "全部", en: "All" },
  "sp.noneInCat": { zh: "这个分类下暂无结果", en: "No results in this category" },
  "sp.noneTotal": { zh: "暂未找到相关内容", en: "Nothing found" },
  "sp.noneTotalHint": { zh: "试试更简短的关键词，或从上方的推荐词开始探索。", en: "Try a shorter keyword or one of the suggestions above." },
  "sp.noneCatHint": { zh: "其他分类中还有相关线索，可以查看全部结果。", en: "Other categories may match — view all results." },
  "sp.viewAll": { zh: "查看全部结果", en: "View all results" },
  "sp.lecturePrefix": { zh: "第{n}讲 ", en: "Lecture {n} " },
  "sp.catDescLectures": { zh: "回到讲义，读懂知识的来处", en: "Go back to the source lecture" },
  "sp.catDescConcepts": { zh: "连接概念，发现知识的脉络", en: "Connect concepts, find the threads" },
  "sp.catDescEntities": { zh: "从人物、机构与工具展开探索", en: "Explore people, labs and tools" },

  // ── Podcast page ───────────────────────────────────
  "pp.eyebrow": { zh: "生物工程播客 / BME PODCAST", en: "BME Podcast" },
  "pp.title": { zh: "声音里的生物医学工程", en: "Biomedical Engineering, in Sound" },
  "pp.intro": {
    zh: "十三集配套播客，把二十五讲讲义讲成可听的故事——从把机器塞进身体，到炸毁癌细胞的高速公路。在下方节目单点选任意一集，播放器即可切换内容；每集标注了对应讲次，可回到原文对照阅读。",
    en: "Thirteen episodes retell the 25 lectures as stories — from putting machines into bodies to blowing up the cancer highway. Pick any episode below and the player switches to it; each one is tagged with the lectures it covers.",
  },
  "pp.statEpisodes": { zh: "集音频", en: "episodes" },
  "pp.statLectures": { zh: "讲被覆盖", en: "lectures covered" },
  "pp.statFormat": { zh: "m4a · 支持拖动进度", en: "m4a · seekable streaming" },
  "pp.loading": { zh: "正在载入播客", en: "Loading podcasts" },
  "pp.loadingHint": { zh: "请稍候，节目单即将呈现。", en: "The episode list is on its way." },
  "pp.failed": { zh: "播客暂未载入", en: "Podcasts unavailable" },
  "pp.failedDesc": { zh: "播客列表暂时无法加载，请稍后重试。", en: "The episode list could not load; retry shortly." },
  "pp.nowPlaying": { zh: "正在播放 · ", en: "Now playing · " },
  "pp.player": { zh: "播放器", en: "Player" },
  "pp.playlist": { zh: "节目单", en: "Playlist" },
  "pp.playlistHint": { zh: "{n} 集 · 点选切换播放", en: "{n} episodes · click to play" },
  "pp.play": { zh: "播放", en: "Play" },
  "pp.pause": { zh: "暂停", en: "Pause" },
  "pp.episode": { zh: "EP", en: "EP" },
  "pp.corresponding": { zh: "对应讲次", en: "Covers" },
  "pp.lectureChip": { zh: "第{n}讲", en: "Lecture {n}" },

  // ── Home page ──────────────────────────────────────
  "hp.kicker": { zh: "BIOMEDICAL ENGINEERING · YALE BENG 100", en: "BIOMEDICAL ENGINEERING · YALE BENG 100" },
  "hp.title1": { zh: "大学生物医学工程", en: "Biomedical Engineering" },
  "hp.title2": { zh: "知识档案", en: "Knowledge Archive" },
  "hp.lede": {
    zh: "二十五讲耶鲁公开课程，拆解为 90 个核心概念与 67 个实体，织成一张可浏览、可搜索、可收听的工程知识网络。",
    en: "25 Open Yale Courses lectures distilled into 90 core concepts and 67 entities — a browsable, searchable, listenable network of engineering knowledge.",
  },
  "hp.actions.graph": { zh: "进入知识图谱", en: "Explore the graph" },
  "hp.actions.lectures": { zh: "浏览课程讲义", en: "Browse lectures" },
  "hp.booksTitle": { zh: "单元书架", en: "Unit shelves" },
  "hp.unitsTitle": { zh: "十二个主题单元", en: "Twelve Thematic Units" },
  "hp.unitsSub": { zh: "从导论到人工器官，循着课程脉络抵达每一讲。", en: "From introduction to artificial organs — follow the course spine to every lecture." },
  "hp.lecturesN": { zh: "{n} 讲", en: "{n} lectures" },
  "hp.exploreTitle": { zh: "三条探索路径", en: "Three ways in" },
  "hp.exploreGraph": { zh: "知识图谱", en: "Knowledge Graph" },
  "hp.exploreGraphDesc": { zh: "567 条关系织成的网络，节点可点选、可聚焦到单讲。", en: "567 links woven into a network — click nodes, focus a lecture." },
  "hp.exploreLecture": { zh: "课程讲义", en: "Lectures" },
  "hp.exploreLectureDesc": { zh: "知识摘要 + 讲义全文对照，配核心概念与实体清单。", en: "Overview plus full transcript, with concepts and entities attached." },
  "hp.explorePodcast": { zh: "配套播客", en: "Podcasts" },
  "hp.explorePodcastDesc": { zh: "13 集音频把讲次讲成故事，页内即点即听。", en: "13 audio episodes retell the lectures — click and listen in page." },
  "hp.footer": { zh: "素材：大学生物医学工程课程 · Biomedical-Engineering-wiki · 生物工程播客", en: "Sources: course transcripts · Biomedical-Engineering-wiki · BME podcasts" },
  "hp.statsLine": { zh: "讲课程 · {c} 个概念 · {e} 个实体 · {r} 条关系", en: "lectures · {c} concepts · {e} entities · {r} relations" },

  // ── Labels ─────────────────────────────────────────
  "label.lecture": { zh: "课程", en: "Lecture" },
  "label.concept": { zh: "概念", en: "Concept" },
  "label.entity": { zh: "实体", en: "Entity" },
  "label.covers": { zh: "讲解", en: "covers" },
  "label.mentions": { zh: "提及", en: "mentions" },
  "label.related": { zh: "相关", en: "related" },

  // ── Error boundary ─────────────────────────────────
  "err.title": { zh: "页面暂时无法显示", en: "Page unavailable" },
  "err.desc": { zh: "页面资源可能尚未载入。请重新加载，或返回导读继续浏览。", en: "Page assets may not have loaded. Reload, or return home." },
  "err.reload": { zh: "重新加载页面", en: "Reload page" },
  "err.back": { zh: "返回导读", en: "Back home" },
  "err.eyebrow": { zh: "档案暂未打开", en: "Not opened yet" },
};

export const EN_UNIT_DESC: Record<string, string> = {
  "Introduction to Biomedical Engineering": "What BME is — engineering eyes on medicine, from history to today's practice.",
  "Genetic Engineering": "Recombinant DNA to gene therapy: rewriting the book of life.",
  "Cell Culture Engineering": "Growing cells under control — media, bioreactors and the numbers behind them.",
  "Cell Signaling & Immunology": "Receptors, ligands and the immune system engineered into vaccines and drugs.",
  "Biomolecular Engineering": "Drug delivery, pharmacokinetics and biomaterials as engineering systems.",
  "Cardiovascular Physiology": "Pressure, flow and resistance — the heart as a pumping circuit.",
  "Renal Physiology": "Filtration and reabsorption: the kidney recovering 180 litres a day.",
  "Biomechanics & Orthopedics": "Bone, stress and implants — the body's physical engine.",
  "Biomedical Imaging": "Seeing inside: X-ray CT, MRI, ultrasound and their trade-offs.",
  "Tissue Engineering": "Scaffolds, cells and bioreactors — growing organs in the lab.",
  "BME & Cancer": "Targeting tumors: from drug highways to engineered immunity.",
  "Artificial Organs": "From wooden toes to total artificial hearts — replacing the irreplaceable.",
};

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** Pick a localized content field; falls back to Chinese when English is absent. */
  pick: <T>(zhValue: T | null | undefined, enValue?: T | null) => T | null | undefined;
  name: (zhName: string, enName?: string | null) => string;
}

const LangContext = createContext<LangState | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "en" || saved === "zh" ? saved : "zh";
    } catch {
      return "zh";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Language preference still works for the session without storage.
    }
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const t = useCallback((key: string, vars?: Record<string, string | number>) => {
    const entry = messages[key];
    let text = entry ? entry[lang] : key;
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.split(`{${name}}`).join(String(value));
      }
    }
    return text;
  }, [lang]);

  const pick = useCallback(<T,>(zhValue: T | null | undefined, enValue?: T | null): T | null | undefined =>
    lang === "en" && enValue ? enValue : zhValue, [lang]);

  const name = useCallback((zhName: string, enName?: string | null) =>
    lang === "en" && enName ? enName : zhName, [lang]);

  return <LangContext.Provider value={{ lang, setLang, t, pick, name }}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LangProvider");
  return ctx;
}

/** Static helpers for class components (error boundary etc.). */
export function getStoredLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

export function tStatic(key: string, lang: Lang): string {
  const entry = messages[key];
  return entry ? entry[lang] : key;
}
