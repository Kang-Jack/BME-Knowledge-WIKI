import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api/client";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { LectureSummary } from "../types";
import "../styles/podcast.css";
import "../styles/references.css";

const PLAYLIST_URL = "https://www.youtube.com/playlist?list=PL27E877E8206F196B";
const OYC_COURSE_URL = "https://oyc.yale.edu/biomedical-engineering/beng-100";
const OYC_LECTURE_URL = (n: number) => `${OYC_COURSE_URL}/lecture-${n}`;
const YALE_ONLINE_URL = "https://online.yale.edu/courses/frontiers-biomedical-engineering";
const OYC_TERMS_URL = "https://oyc.yale.edu/terms";

const PIPELINE = {
  zh: [
    { title: "课程视频与官方逐字稿", desc: "来自 Yale BENG 100（Open Yale Courses / YouTube 播放列表），即原始讲授内容。" },
    { title: "讲义整理（中英对照）", desc: "在官方逐字稿基础上整理、校订并翻译为中文讲义，即本站「讲义原文」的中/英两个版本。" },
    { title: "知识层抽取（wiki）", desc: "从讲义中提炼概念、实体及其关联，构成知识图谱与洞察面板，全部可回溯到具体讲次。" },
    { title: "播客二次创作", desc: "《生物工程播客》为基于讲义内容的中文改写讲述，属二次创作；表述以原课程为准。" },
  ],
  en: [
    { title: "Lecture videos & official transcripts", desc: "From Yale BENG 100 (Open Yale Courses / the YouTube playlist) — the original teaching content." },
    { title: "Curated transcripts (ZH/EN)", desc: "Official transcripts organized, proofread and translated into Chinese — the bilingual transcripts on this site." },
    { title: "Knowledge extraction (wiki)", desc: "Concepts and entities distilled from the lectures, powering the graph and insight panels, each traceable to a lecture." },
    { title: "Podcast adaptations", desc: "The Chinese podcast series retells lecture material as narration — a derivative work; the original course prevails." },
  ],
};

export default function ReferencesPage() {
  const { t, lang, name } = useLang();
  const [lectures, setLectures] = useState<LectureSummary[]>([]);

  useEffect(() => {
    let active = true;
    api.lectureToc().then((items) => { if (active) setLectures(items); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const facts = [
    { label: t("rp.institution"), value: t("rp.institutionValue") },
    { label: t("rp.instructor"), value: t("rp.instructorValue") },
    { label: t("rp.recorded"), value: t("rp.recordedValue") },
  ];
  const links = [
    { href: PLAYLIST_URL, text: t("rp.linkPlaylist") },
    { href: OYC_COURSE_URL, text: t("rp.linkOyc") },
    { href: YALE_ONLINE_URL, text: t("rp.linkYale") },
  ];

  return (
    <div className="page-inner references-page">
      <header className="podcast-heading">
        <div>
          <div className="eyebrow">{t("rp.eyebrow")}</div>
          <h1><Icon name="compass" size={26} />{t("rp.title")}</h1>
          <p>{t("rp.intro")}</p>
        </div>
      </header>

      <section className="panel ref-course-card" aria-label={t("rp.srcCourse")}>
        <div className="ref-facts">
          {facts.map((fact) => (
            <div key={fact.label}>
              <div className="eyebrow">{fact.label}</div>
              <strong>{fact.value}</strong>
            </div>
          ))}
        </div>
        <ul className="ref-links">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">{link.href.includes("youtube") ? <Icon name="play" size={15} /> : <Icon name="arrow-right" size={15} />}<span>{link.text}</span><code>{link.href}</code></a>
            </li>
          ))}
        </ul>
        <p className="ref-license">{t("rp.license")} <a href={OYC_TERMS_URL} target="_blank" rel="noopener noreferrer">{t("rp.linkTerms")}</a></p>
      </section>

      <section aria-label={t("rp.tableTitle")}>
        <div className="podcast-list-heading">
          <span className="eyebrow">{t("rp.tableTitle")}</span>
          <span>{t("rp.tableSub")}</span>
        </div>
        <div className="panel ref-table">
          <div className="ref-row ref-row--head">
            <span>{t("rp.colLecture")}</span>
            <span>{t("rp.colTitle")}</span>
            <span>{t("rp.colOfficial")}</span>
            <span>{t("rp.colPlaylist")}</span>
          </div>
          {lectures.map((lecture) => (
            <div className="ref-row" key={lecture.id}>
              <span className="ref-num">{String(lecture.number).padStart(2, "0")}</span>
              <span className="ref-title">
                <Link to={`/lectures/${lecture.id}`}>{name(lecture.title, lecture.title_en)}</Link>
                <small>{lang === "en" ? lecture.title : lecture.title_en}</small>
              </span>
              <span className="ref-official">
                <a href={OYC_LECTURE_URL(lecture.number)} target="_blank" rel="noopener noreferrer">{t("rp.oycLink", { n: lecture.number })}<Icon name="arrow-right" size={13} /></a>
              </span>
              <span className="ref-playlist">
                <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" title={lecture.title_en ?? lecture.title}><Icon name="play" size={13} /><small>{t("rp.playlistNote")}</small></a>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-label={t("rp.pipelineTitle")}>
        <div className="podcast-list-heading"><span className="eyebrow">{t("rp.pipelineTitle")}</span></div>
        <div className="ref-pipeline">
          {PIPELINE[lang].map((step, index) => (
            <article className="panel ref-step" key={step.title}>
              <span className="ref-step-number">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <p className="ref-disclaimer">{t("rp.disclaimer")}</p>
    </div>
  );
}
