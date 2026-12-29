import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";

import { api, ApiError, mediaUrl } from "../api/client";
import LectureInsightsPanel from "../components/LectureInsightsPanel";
import LectureTOC from "../components/LectureTOC";
import ReadingToolbar from "../components/ReadingToolbar";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { Lecture, LectureCatalogItem, LectureInsights, LectureSummary } from "../types";
import "../styles/reading.css";
import "../styles/catalog.css";

const UNIT_NUMERALS = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖", "拾", "拾壹", "拾贰"];
const FONT_SIZE_KEY = "bme-reading-font-size";

function stripMarkdown(text: string): string {
  return text
    .replace(/^#+\s*/gm, "")
    .replace(/^>\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[\[(.+?)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/\n+/g, " ")
    .trim();
}

function initialFontSize(): number {
  try {
    const saved = Number(localStorage.getItem(FONT_SIZE_KEY));
    return [16, 18, 20, 22].includes(saved) ? saved : 18;
  } catch {
    return 18;
  }
}

export default function LecturePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang, name, pick } = useLang();
  const [searchParams] = useSearchParams();
  const currentLectureId = Number(id ?? "0");
  const validLectureId = id !== undefined && /^\d+$/.test(id) && Number.isSafeInteger(currentLectureId);
  const titleQuery = (searchParams.get("q") ?? "").trim();
  const unitParam = searchParams.get("unit") ?? "";
  const [lectures, setLectures] = useState<LectureCatalogItem[]>([]);
  const [lecture, setLecture] = useState<Lecture | null>(null);
  const [insights, setInsights] = useState<LectureInsights | null>(null);
  const [tocList, setTocList] = useState<LectureSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lectureMissing, setLectureMissing] = useState(false);
  const [retry, setRetry] = useState(0);
  const [insightsRetry, setInsightsRetry] = useState(0);
  const [insightsError, setInsightsError] = useState(false);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [showTranscript, setShowTranscript] = useState(true);
  const articleBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setLectureMissing(false);
    setLecture(null);

    async function load() {
      try {
        if (id) {
          if (!validLectureId) {
            if (active) {
              setLectureMissing(true);
              setError(t("lec.invalidLink"));
            }
            return;
          }
          const item = await api.lecture(currentLectureId);
          if (active) setLecture(item);
        } else {
          const items = await api.lectureCatalog();
          if (active) setLectures(items);
        }
      } catch (cause) {
        if (!active) return;
        if (id && cause instanceof ApiError && cause.status === 404) {
          setLectureMissing(true);
          setError(t("lec.notFoundDesc"));
        } else {
          setError(id ? t("lec.loadFailed") : t("lec.catalogFailed"));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => { active = false; };
  }, [id, currentLectureId, validLectureId, retry, t]);

  useEffect(() => {
    let active = true;
    setInsights(null);
    setInsightsError(false);
    if (validLectureId) {
      api.lectureInsights(currentLectureId)
        .then((data) => { if (active) setInsights(data); })
        .catch(() => { if (active) setInsightsError(true); });
    }
    return () => { active = false; };
  }, [validLectureId, currentLectureId, retry, insightsRetry]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SIZE_KEY, String(fontSize));
    } catch {
      // Reading controls still work when browser storage is unavailable.
    }
  }, [fontSize]);

  const currentIndex = tocList.findIndex((item) => item.id === currentLectureId);
  const prevLecture = currentIndex > 0 ? tocList[currentIndex - 1] : null;
  const nextLecture = currentIndex >= 0 ? tocList[currentIndex + 1] : null;
  const state = loading ? (
    <div className="reading-state" role="status">
      <span className="reading-state-mark"><Icon name="book" size={28} /></span>
      <h2>{t("lec.opening")}</h2>
      <p>{t("lec.openingHint")}</p>
    </div>
  ) : error ? (
    <div className="reading-state reading-state--error" role="alert">
      <h2>{lectureMissing ? t("lec.notFound") : t("lec.unavailable")}</h2>
      <p>{error}</p>
      {lectureMissing ? <Link className="reading-action" to="/lectures">{t("lec.browseCatalog")}</Link> : <button type="button" className="reading-action" onClick={() => setRetry((value) => value + 1)}>{t("toc.retry")}</button>}
    </div>
  ) : null;

  if (id) {
    const transcriptBody = pick(lecture?.transcript, lecture?.transcript_en) ?? null;
    return (
      <div className="page-with-toc reading-layout">
        <LectureTOC currentLectureId={currentLectureId} onSelect={(nextId) => navigate(`/lectures/${nextId}`)} onLoad={setTocList} />
        <div className="toc-page-main article-page-main">
          <ReadingToolbar
            catalogHref="/lectures"
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            contentRef={articleBodyRef}
            contentReady={!loading && !error && !!lecture?.summary.trim()}
            articleId={lecture?.id}
            articleTitle={lecture ? name(lecture.title, lecture.title_en) : undefined}
          />
          {state}
          {!loading && !error && lecture && lecture.id === currentLectureId && (
            <article className="panel article-detail reading-document" style={{ "--reading-font-size": `${fontSize}px` } as CSSProperties}>
              <header className="reading-document-header">
                <div className="eyebrow">{t("lec.lectureOf", { n: lecture.number })} <span aria-hidden="true">/</span> {name(lecture.unit ?? "", lecture.unit_en) || t("lec.catalogTitle")}</div>
                <h1>{name(lecture.title, lecture.title_en)}</h1>
                <div className="article-detail-meta">
                  {lang === "en" ? lecture.title
                    : lecture.title_en && <span className="lecture-title-en">{lecture.title_en}</span>}
                  {lecture.unit && <span className="article-meta-chip">{name(lecture.unit, lecture.unit_en)}</span>}
                  {lecture.tags.slice(0, 5).map((tag) => <span key={tag} className="article-meta-tag">{tag}</span>)}
                </div>
              </header>
              <div className="article-body" ref={articleBodyRef}>
                {lecture.podcasts.length > 0 && (
                  <section className="lecture-block lecture-podcasts" aria-label={t("lec.blockPodcasts")}>
                    <div className="lecture-block-heading"><Icon name="audio" size={16} />{t("lec.blockPodcasts")}</div>
                    {lecture.podcasts.map((podcast) => (
                      <div className="podcast-item" key={podcast.id}>
                        <div className="podcast-item-head">
                          <span className="podcast-episode">EP{podcast.episode}{podcast.part}</span>
                          <strong>{podcast.title}</strong>
                        </div>
                        <audio controls preload="none" src={mediaUrl(podcast.url)} />
                      </div>
                    ))}
                  </section>
                )}
                <section className="lecture-block">
                  <div className="lecture-block-heading"><Icon name="graph" size={16} />{t("lec.blockSummary")}{lang === "en" && <span className="lecture-block-lang">中文</span>}</div>
                  <ReactMarkdown>{lecture.summary}</ReactMarkdown>
                </section>
                {transcriptBody && (
                  <section className="lecture-block">
                    <div className="lecture-block-heading">
                      <Icon name="book" size={16} />{t("lec.blockTranscript")}
                      <button type="button" className="lecture-collapse-btn" onClick={() => setShowTranscript((value) => !value)}>
                        {showTranscript ? t("toc.collapse") : t("toc.expand")}<Icon name="chevron-down" size={14} className={showTranscript ? "toc-chevron is-open" : "toc-chevron"} />
                      </button>
                    </div>
                    {showTranscript && <ReactMarkdown>{transcriptBody}</ReactMarkdown>}
                  </section>
                )}
              </div>
              <div className="reading-end-mark" aria-hidden="true">· · ·</div>
              {insights && <LectureInsightsPanel lectureId={currentLectureId} concepts={insights.concepts} entities={insights.entities} />}
              {insightsError && (
                <div className="reading-insights-error" role="status">
                  <span>{t("lec.insightsFailed")}</span>
                  <button type="button" onClick={() => setInsightsRetry((value) => value + 1)}>{t("lec.insightsRetry")}</button>
                </div>
              )}
              {(prevLecture || nextLecture) && (
                <nav className="article-nav" aria-label={t("lec.navLabel")}>
                  <div>{prevLecture && (
                    <Link className="article-nav-btn" to={`/lectures/${prevLecture.id}`}>
                      <span className="article-nav-label">{t("lec.prev")}</span>
                      <span className="article-nav-title">{name(prevLecture.title, prevLecture.title_en)}</span>
                    </Link>
                  )}</div>
                  <div>{nextLecture && (
                    <Link className="article-nav-btn article-nav-btn--next" to={`/lectures/${nextLecture.id}`}>
                      <span className="article-nav-label">{t("lec.next")} <Icon name="arrow-right" size={14} /></span>
                      <span className="article-nav-title">{name(nextLecture.title, nextLecture.title_en)}</span>
                    </Link>
                  )}</div>
                </nav>
              )}
            </article>
          )}
        </div>
      </div>
    );
  }

  const normalizedQuery = titleQuery.toLocaleLowerCase();
  const visibleLectures = lectures.filter((item) =>
    (!unitParam || item.unit === unitParam) &&
    (!normalizedQuery || item.title.toLocaleLowerCase().includes(normalizedQuery) || (item.title_en ?? "").toLocaleLowerCase().includes(normalizedQuery)),
  );
  const units = Array.from(new Set(lectures.map((item) => item.unit ?? t("toc.other"))));
  const unitEnOf = (unit: string) => lectures.find((item) => (item.unit ?? t("toc.other")) === unit)?.unit_en ?? null;
  const groups = units.map((unit) => ({ unit, items: visibleLectures.filter((item) => (item.unit ?? t("toc.other")) === unit) })).filter((group) => group.items.length > 0);

  return (
    <div className="page-inner reading-catalog">
      <header className="reading-catalog-heading">
        <div>
          <div className="eyebrow">{t("lec.eyebrow")}</div>
          <h1>{t("lec.catalogTitle")}</h1>
          <p>{t("lec.catalogIntro")}</p>
        </div>
        <div className="reading-catalog-count"><strong>{loading || error ? "—" : lectures.length}</strong><span>{loading || error ? t("lec.countUnitLoading") : t("lec.countUnit", { n: units.length })}</span></div>
      </header>
      <div className="reading-catalog-tools">
        <nav className="reading-volume-filters" aria-label={t("lec.filterGroup")}>
          <button type="button" aria-pressed={!unitParam} className={!unitParam ? "active" : ""} onClick={() => navigate("/lectures")}>
            {t("lec.filterAll")}
            {!loading && !error && <span>{lectures.length}</span>}
          </button>
          {units.map((unit) => (
            <button key={unit} type="button" aria-pressed={unitParam === unit} className={unitParam === unit ? "active" : ""} onClick={() => navigate(`/lectures?unit=${encodeURIComponent(unit)}`)}>
              {name(unit, unitEnOf(unit))}
              {!loading && !error && <span>{lectures.filter((item) => item.unit === unit).length}</span>}
            </button>
          ))}
        </nav>
      </div>
      {state}
      {!loading && !error && <>
        <div className="reading-results-note" role="status">
          <span>{titleQuery ? <>{t("lec.noteHint")}<strong>“{titleQuery}”</strong></> : t("lec.noteDefault")}</span>
          <span>{unitParam ? name(unitParam, unitEnOf(unitParam)) : t("lec.noteAll")}<i aria-hidden="true">·</i>{t("lec.noteCount")}<strong>{visibleLectures.length}</strong></span>
        </div>
        {groups.map(({ unit, items }) => {
          const unitIndex = units.indexOf(unit);
          return (
            <section key={unit} className={`reading-volume-section catalog-volume-${unitIndex % 4}`} aria-label={name(unit, unitEnOf(unit))}>
              <div className="reading-volume-heading">
                <span className="catalog-volume-numeral" aria-hidden="true">{lang === "en" ? String(unitIndex + 1).padStart(2, "0") : (UNIT_NUMERALS[unitIndex] ?? "附")}</span>
                <div className="catalog-volume-copy">
                  <div className="catalog-volume-era">UNIT 0{unitIndex + 1}<i aria-hidden="true" />{items.map((item) => item.number).join(" · ")}</div>
                  <h2>{name(unit, unitEnOf(unit))}</h2>
                </div>
                <span className="catalog-volume-count">{t("hp.lecturesN", { n: items.length })}</span>
              </div>
              <div className="reading-article-list">
                {items.map((item) => {
                  const excerpt = stripMarkdown(pick(item.excerpt, item.excerpt_en) ?? "");
                  const displayTitle = name(item.title, item.title_en);
                  return (
                    <Link className="reading-article-row" to={`/lectures/${item.id}`} key={item.id} aria-label={`${t("lec.readAria", { n: item.number })}${displayTitle}`}>
                      <span className="reading-article-number" aria-hidden="true">{String(item.number).padStart(2, "0")}</span>
                      <div className="reading-article-summary">
                        <h3>{displayTitle}{lang === "en" && item.title && <span className="lecture-row-title-en">{item.title}</span>}{lang === "zh" && item.title_en && <span className="lecture-row-title-en">{item.title_en}</span>}</h3>
                        <p>{excerpt ? `${excerpt.slice(0, 96)}${excerpt.length > 96 ? "…" : ""}` : t("lec.excerptPending")}</p>
                      </div>
                      <Icon className="reading-article-arrow" name="arrow-right" size={21} />
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
        {visibleLectures.length === 0 && <div className="reading-state catalog-empty-state">
          <Icon name="book" size={28} />
          <h2>{titleQuery ? t("lec.emptyQuery") : unitParam ? t("lec.emptyUnit") : t("lec.emptyArchive")}</h2>
          <p>{titleQuery ? t("lec.emptyQueryHint") : unitParam ? t("lec.emptyUnitHint") : t("lec.emptyArchiveHint")}</p>
          <div className="catalog-empty-actions">
            {unitParam && <button className="catalog-reset-volume" type="button" onClick={() => navigate("/lectures")}>{t("lec.viewAll")}</button>}
          </div>
        </div>}
      </>}
    </div>
  );
}
