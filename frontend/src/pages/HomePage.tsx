import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api/client";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { LectureSummary, Stats } from "../types";
import "../styles/guide.css";

const PLAYLIST_URL = "https://www.youtube.com/playlist?list=PL27E877E8206F196B";
const OYC_URL = "https://oyc.yale.edu/biomedical-engineering/beng-100";

const TX = {
  zh: {
    kicker: "大学生物医学工程 · 知识基地",
    title: ["把一门耶鲁公开课，", "变成你的知识系统"],
    lede: "这里收录 Yale BENG 100《Frontiers of Biomedical Engineering》全部 25 讲：中英双语讲义、可交互的知识图谱、以及把讲次讲成故事的配套播客——读、览、听三种方式，覆盖从入门到复习的完整闭环。",
    ctaLearn: "开始学习", ctaGraph: "逛知识图谱", ctaListen: "听播客",
    statUnit: "个主题单元",
    secFeatures: "我们能提供什么", secFeaturesSub: "三件核心工具",
    features: [
      { tag: "读", title: "课程讲义", desc: "25 讲中英对照：知识摘要 + 完整讲义原文，按 12 个主题单元编排；阅读工具支持字号调节与原文位置追踪，前后讲一键穿梭。", to: "/lectures", action: "浏览讲义" },
      { tag: "览", title: "知识图谱", desc: "90 个概念、67 个实体、567 条关系织成的全景网络：可整体漫游，也可聚焦单讲；点选任意节点，查看它的直接关联与英文对照。", to: "/graph", action: "打开图谱" },
      { tag: "听", title: "二次创作播客", desc: "13 集中文播客把课程重讲成故事（单播放器 + 节目单，页内即点即听），每集标注覆盖讲次，可跳回原文对照。", to: "/podcasts", action: "去收听" },
    ],
    secAudience: "适合谁来用", secAudienceSub: "五类典型读者",
    audience: [
      { icon: "cap", title: "生医工本科生", desc: "跟课复习、考前串线：图谱把同主题的多讲知识连成一张网，比目录更懂「哪里没学透」。" },
      { icon: "compass", title: "跨专业转行者", desc: "没有生物/医学背景也能起步：每讲摘要先给结论，讲义原文按需展开，播客通勤听。" },
      { icon: "search", title: "研发与临床工作者", desc: "遇到具体概念（如泊肃叶定律、透析、单克隆抗体）直接检索，秒达出处讲次与关联脉络。" },
      { icon: "audio", title: "泛科学爱好者", desc: "不必逐讲啃：从播客和图谱的「相关」边散步式探索，把工程如何改变医学当故事读。" },
      { icon: "edit", title: "备课教师/助教", desc: "概念—实体—讲次的三级结构可直接复用为课件提纲与复习题框架，来源清晰可溯。" },
    ],
    secSource: "内容从哪里来", secSourceSub: "一条透明的加工链",
    pipeline: [
      { title: "公开课原声", desc: "耶鲁 BENG 100（W. Mark Saltzman 教授，2008 春录制，Open Yale Courses 发布），25 讲视频与官方英文逐字稿。" },
      { title: "双语讲义整理", desc: "在官方逐字稿基础上整理、校对并翻译成中文，形成站内「知识摘要 + 讲义原文」中英双版本。" },
      { title: "知识结构提炼", desc: "从讲义中抽取 90 个概念、67 个实体及讲次关联，构成知识图谱与每讲洞察面板，全部可回溯原文。" },
      { title: "播客二次创作", desc: "中文播客为基于讲义内容的改写讲述，属二次创作；概念表述以原课程为准。" },
    ],
    sourceCardTitle: "耶鲁公开课程",
    sourceFacts: [
      ["课程", "BENG 100 · Frontiers of Biomedical Engineering"],
      ["主讲", "W. Mark Saltzman 教授（耶鲁生物医学工程系主任）"],
      ["录制/发布", "2008 年春季 · Open Yale Courses"],
      ["许可", "CC BY-NC-SA 3.0（第三方素材除外）"],
    ],
    linkPlaylist: "YouTube 完整播放列表", linkOyc: "OYC 官方课程页", linkRefs: "逐讲来源对照 →",
    usageTitle: "怎么用起来", usageSub: "三步上手",
    usage: [
      { step: "01", title: "选一条主线", desc: "从主题单元或直接进入某一讲，读摘要定位目标。" },
      { step: "02", title: "顺关系扩散", desc: "在讲义页点「核心概念」进图谱，沿「讲解/相关」边扩展到别讲。" },
      { step: "03", title: "换耳朵巩固", desc: "通勤时用播客复听对应讲次，回站对照原文查漏补缺。" },
    ],
    footerTitle: "生物医学工程知识基地",
    footerNote: "来源公开、结构透明：所有讲义、图谱与播客均可回溯到耶鲁公开课原视频。",
    footerCta1: "从第一讲开始", footerCta2: "来源与版权说明",
  },
  en: {
    kicker: "BIOMEDICAL ENGINEERING · KNOWLEDGE BASE",
    title: ["One Yale open course,", "turned into your knowledge system"],
    lede: "This site hosts all 25 lectures of Yale BENG 100 “Frontiers of Biomedical Engineering”: bilingual transcripts, an interactive knowledge graph, and a companion podcast that retells the course as stories — read, browse and listen for a full loop from first pass to revision.",
    ctaLearn: "Start learning", ctaGraph: "Explore the graph", ctaListen: "Listen",
    statUnit: "thematic units",
    secFeatures: "What you get", secFeaturesSub: "Three core tools",
    features: [
      { tag: "READ", title: "Lectures", desc: "25 bilingual lectures: knowledge overview + full transcript, arranged in 12 thematic units, with reading tools (font size, position tracking) and prev/next jumps.", to: "/lectures", action: "Browse lectures" },
      { tag: "VIEW", title: "Knowledge Graph", desc: "A network of 90 concepts, 67 entities and 567 relations. Roam the whole archive or focus one lecture; click any node for its direct links, with English labels.", to: "/graph", action: "Open graph" },
      { tag: "LISTEN", title: "Companion Podcast", desc: "13 Chinese podcast episodes retelling the course (single player + playlist, click and listen). Each episode is tagged with the lectures it covers.", to: "/podcasts", action: "Press play" },
    ],
    secAudience: "Who it's for", secAudienceSub: "Five typical readers",
    audience: [
      { icon: "cap", title: "BME undergrads", desc: "Revise and connect the dots: the graph links topics across lectures, showing what you haven't tied together yet." },
      { icon: "compass", title: "Career switchers", desc: "No biology background needed — each lecture opens with a summary; the full transcript is one click deeper, podcasts fill commute time." },
      { icon: "search", title: "R&D & clinicians", desc: "Hit a concrete term (Poiseuille's law, dialysis, mAbs)? Search lands you on the source lecture and its neighbourhood." },
      { icon: "audio", title: "Science enthusiasts", desc: "Don't grind lectures in order — wander the graph's “related” edges and podcasts, and read how engineering changes medicine." },
      { icon: "edit", title: "Teachers & TAs", desc: "The lecture–concept–entity structure doubles as a lecture-outline and review-question skeleton, fully traceable to sources." },
    ],
    secSource: "Where content comes from", secSourceSub: "A transparent pipeline",
    pipeline: [
      { title: "Open-course originals", desc: "Yale BENG 100 (Prof. W. Mark Saltzman, recorded Spring 2008, published by Open Yale Courses): 25 videos and official English transcripts." },
      { title: "Curated bilingual transcripts", desc: "Official transcripts organized, proofread and translated into Chinese — the overview + transcript you read here." },
      { title: "Knowledge extraction", desc: "90 concepts, 67 entities and lecture links distilled from the transcripts, powering the graph and insight panels; all traceable." },
      { title: "Podcast adaptations", desc: "The Chinese podcast retells lecture content as narration — a derivative work; the original course prevails." },
    ],
    sourceCardTitle: "The open course",
    sourceFacts: [
      ["Course", "BENG 100 · Frontiers of Biomedical Engineering"],
      ["Instructor", "Prof. W. Mark Saltzman (Chair of Biomedical Engineering, Yale)"],
      ["Recorded", "Spring 2008 · Open Yale Courses"],
      ["License", "CC BY-NC-SA 3.0 (third-party content excluded)"],
    ],
    linkPlaylist: "YouTube playlist", linkOyc: "OYC course page", linkRefs: "Lecture-by-lecture sources →",
    usageTitle: "How to use it", usageSub: "Three steps",
    usage: [
      { step: "01", title: "Pick a track", desc: "Enter a thematic unit or a single lecture; use the overview to locate your goal." },
      { step: "02", title: "Follow the links", desc: "From a lecture, jump into the graph via its key concepts and expand along covers/related edges." },
      { step: "03", title: "Reinforce by ear", desc: "Re-listen to the matching podcast episode on the go, then check gaps against the transcript." },
    ],
    footerTitle: "BME Knowledge Base",
    footerNote: "Open sources, transparent structure: every transcript, node and episode traces back to the original Yale course.",
    footerCta1: "Start from Lecture 1", footerCta2: "References & credits",
  },
};

export default function HomePage() {
  const { lang } = useLang();
  const tx = TX[lang];
  const [stats, setStats] = useState<Stats | null>(null);
  const [units, setUnits] = useState<LectureSummary[]>([]);

  useEffect(() => {
    let active = true;
    api.stats().then((d) => { if (active) { setStats(d); setUnits(d.units); } }).catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className="page-inner guide-page home-landing">
      <section className="archive-hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span />{tx.kicker}</div>
          <h1>{tx.title[0]}<br /><span>{tx.title[1]}</span></h1>
          <p>{tx.lede}</p>
          <div className="hero-actions">
            <Link className="button-primary" to="/lectures">{tx.ctaLearn} <Icon name="arrow-right" size={16} /></Link>
            <Link className="hero-secondary" to="/graph"><Icon name="graph" size={17} />{tx.ctaGraph}</Link>
            <Link className="hero-secondary" to="/podcasts"><Icon name="audio" size={17} />{tx.ctaListen}</Link>
          </div>
          <div className="hero-footnote">
            <span>{stats?.lectures ?? 25} {lang === "zh" ? "讲课程" : "lectures"}</span><i />
            <span>{stats?.concepts ?? 90} {lang === "zh" ? "概念" : "concepts"}</span><i />
            <span>{stats?.entities ?? 67} {lang === "zh" ? "实体" : "entities"}</span><i />
            <span>{stats?.relations ?? 567} {lang === "zh" ? "条关系" : "relations"}</span><i />
            <span>{stats ? `${stats.units.length} ${tx.statUnit}` : "12"}</span>
          </div>
        </div>
        <div className="hero-collection" aria-hidden="true">
          <div className="collection-caption">YALE · BENG 100</div>
          <div className="collection-books">
            <div className="collection-book book-tone-0"><div className="book-topline">读</div><div className="book-volume">25</div><div className="book-title">LECTURES</div><div className="book-year">中英双语讲义</div></div>
            <div className="collection-book book-tone-1"><div className="book-topline">览</div><div className="book-volume">567</div><div className="book-title">RELATIONS</div><div className="book-year">知识图谱</div></div>
            <div className="collection-book book-tone-2"><div className="book-topline">听</div><div className="book-volume">13</div><div className="book-title">PODCASTS</div><div className="book-year">二次创作播客</div></div>
            <div className="collection-book book-tone-3"><div className="book-topline">源</div><div className="book-volume">100%</div><div className="book-title">OPEN COURSE</div><div className="book-year">公开课来源</div></div>
          </div>
          <div className="collection-baseline">{lang === "zh" ? "公开课 ·  openly licensed" : "Open Yale Courses"}</div>
        </div>
      </section>

      <section className="explore-section">
        <div className="section-heading">
          <div><div className="eyebrow">{tx.secFeatures}</div><h2>{tx.secFeaturesSub}</h2></div>
        </div>
        <div className="pathway-grid">
          {tx.features.map((card, index) => (
            <Link className="pathway-card" to={card.to} key={card.title}>
              <div className="pathway-top">
                <span className="pathway-icon"><Icon name={(["book", "graph", "audio"] as const)[index]} size={22} /></span>
                <span className="pathway-number">{card.tag}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.desc}</p>
              <div className="pathway-action">{card.action} <span className="pathway-arrow"><Icon name="arrow-right" size={15} /></span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="explore-section home-audience">
        <div className="section-heading">
          <div><div className="eyebrow">{tx.secAudience}</div><h2>{tx.secAudienceSub}</h2></div>
        </div>
        <div className="audience-grid">
          {tx.audience.map((item) => (
            <article className="panel audience-card" key={item.title}>
              <span className="audience-icon"><Icon name={item.icon as "cap"} size={20} /></span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="volume-section home-source">
        <div className="section-heading">
          <div><div className="eyebrow">{tx.secSource}</div><h2>{tx.secSourceSub}</h2></div>
          <Link className="section-link" to="/references">{tx.linkRefs}</Link>
        </div>
        <div className="source-layout">
          <div className="source-pipeline">
            {tx.pipeline.map((step, index) => (
              <div className="source-step" key={step.title}>
                <span className="source-step-num">0{index + 1}</span>
                <div><h3>{step.title}</h3><p>{step.desc}</p></div>
              </div>
            ))}
          </div>
          <aside className="panel source-card">
            <h3>{tx.sourceCardTitle}</h3>
            <dl>
              {tx.sourceFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <div className="source-links">
              <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer"><Icon name="play" size={14} />{tx.linkPlaylist}</a>
              <a href={OYC_URL} target="_blank" rel="noopener noreferrer"><Icon name="arrow-right" size={14} />{tx.linkOyc}</a>
            </div>
          </aside>
        </div>
        {units.length > 0 && (
          <div className="home-unit-chips" aria-label={lang === "zh" ? "主题单元" : "Thematic units"}>
            {units.map((item) => (
              <Link key={item.unit} to={`/lectures?unit=${encodeURIComponent(item.unit ?? "")}`}>
                {lang === "en" ? (item.unit_en ?? item.unit) : item.unit}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="explore-section home-usage">
        <div className="section-heading">
          <div><div className="eyebrow">{tx.usageTitle}</div><h2>{tx.usageSub}</h2></div>
        </div>
        <div className="usage-steps">
          {tx.usage.map((s) => (
            <div className="usage-step" key={s.step}>
              <span className="usage-step-num">{s.step}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="guide-footer">
        <div>
          <span className="footer-mark">{lang === "en" ? "B" : "生"}</span>
          <p>{tx.footerTitle}<small>{tx.footerNote}</small></p>
        </div>
        <div className="guide-footer-links">
          <Link to="/references">{tx.footerCta2} <Icon name="arrow-right" size={14} /></Link>
          <Link to="/lectures/1">{tx.footerCta1}<Icon name="arrow-right" size={14} /></Link>
        </div>
      </footer>
    </div>
  );
}
