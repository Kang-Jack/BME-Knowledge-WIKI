import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { api } from "../api/client";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { SearchResults } from "../types";
import "../styles/search.css";

const recommendations = {
  zh: ["动作电位", "基因工程", "心血管", "组织工程", "透析", "MRI"],
  en: ["action potential", "insulin", "cardiovascular", "tissue engineering", "dialysis", "MRI"],
};

type CategoryKey = "lectures" | "concepts" | "entities";
type CategoryDef = { key: CategoryKey; icon: "book" | "graph" | "compass"; titleKey: string; descKey: string };
const categoryDefs: CategoryDef[] = [
  { key: "lectures", icon: "book", titleKey: "sp.catLectures", descKey: "sp.catDescLectures" },
  { key: "concepts", icon: "graph", titleKey: "sp.catConcepts", descKey: "sp.catDescConcepts" },
  { key: "entities", icon: "compass", titleKey: "sp.catEntities", descKey: "sp.catDescEntities" },
];

type SearchState = {
  query: string;
  status: "idle" | "loading" | "success" | "error";
  data: SearchResults | null;
};
type ResultItem = { label: string; meta: string; description: string; to: string };

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang, name, pick } = useLang();
  const query = (searchParams.get("q") ?? "").trim();
  const categoryParam = searchParams.get("category");
  const filter = categoryDefs.find((category) => category.key === categoryParam)?.key ?? "all";
  const [input, setInput] = useState(query);
  const [retryVersion, setRetryVersion] = useState(0);
  const [state, setState] = useState<SearchState>({ query: "", status: "idle", data: null });
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsHeadingRef = useRef<HTMLDivElement>(null);
  const pendingCategoryScroll = useRef<{ filter: CategoryKey | "all"; query: string } | null>(null);
  const composingRef = useRef(false);

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    const pending = pendingCategoryScroll.current;
    pendingCategoryScroll.current = null;
    if (pending?.filter === filter && pending.query === query) {
      resultsHeadingRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
    }
  }, [filter, query]);

  useEffect(() => {
    let active = true;
    if (!query) {
      setState({ query, status: "idle", data: null });
      return;
    }

    setState({ query, status: "loading", data: null });
    api.search(query).then(
      (data) => {
        if (active) setState({ query, status: "success", data });
      },
      () => {
        if (active) setState({ query, status: "error", data: null });
      },
    );

    return () => {
      active = false;
    };
  }, [query, retryVersion]);

  function search(value: string) {
    pendingCategoryScroll.current = null;
    const nextQuery = value.trim();
    setInput(nextQuery);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("category");
    if (nextQuery) nextParams.set("q", nextQuery);
    else nextParams.delete("q");
    if (nextQuery === query) {
      if (searchParams.toString() !== nextParams.toString()) setSearchParams(nextParams, { replace: true });
      if (nextQuery) setRetryVersion((version) => version + 1);
      return;
    }
    setSearchParams(nextParams);
  }

  function selectCategory(category: CategoryKey | "all") {
    if (category === filter) return;
    const nextParams = new URLSearchParams(searchParams);
    if (category === "all") nextParams.delete("category");
    else nextParams.set("category", category);
    pendingCategoryScroll.current = { filter: category, query };
    setSearchParams(nextParams, { replace: true });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composingRef.current) return;
    search(input);
  }

  const loading = Boolean(query) && (state.query !== query || state.status === "loading" || state.status === "idle");
  const results = state.query === query && state.status === "success" ? state.data : null;
  const error = query && state.query === query && state.status === "error";
  const total = results ? categoryDefs.reduce((count, category) => count + results[category.key].length, 0) : 0;
  const visibleCount = results ? (filter === "all" ? total : results[filter].length) : 0;

  return (
    <div className={`page-inner search-page${query ? " search-page--active" : ""}`}>
      <header className="search-heading">
        <div className="search-eyebrow"><span />{t("sp.eyebrow")} <span className="search-eyebrow-en">{t("sp.eyebrowEn")}</span></div>
        <h1 dangerouslySetInnerHTML={{ __html: t("sp.headline") }} />
        <p>{t("sp.sub")}</p>
      </header>

      <form className="archive-search-form" role="search" onSubmit={handleSearch}>
        <label className="search-input-label" htmlFor="archive-query">{t("sp.inputLabel")}</label>
        <div className="archive-search-field">
          <Icon name="search" size={23} />
          <input
            autoComplete="off"
            autoFocus
            id="archive-query"
            onChange={(event) => setInput(event.target.value)}
            onCompositionStart={() => { composingRef.current = true; }}
            onCompositionEnd={() => { composingRef.current = false; }}
            onKeyDown={(event) => {
              // Safari can end composition before Enter's keydown and report
              // isComposing=false; keyCode 229 still marks that IME keystroke.
              if (event.key === "Enter" && (composingRef.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) event.preventDefault();
            }}
            placeholder={t("sp.placeholder2")}
            ref={inputRef}
            type="search"
            value={input}
          />
          {(input || query) && (
            <button
              aria-label={t("sp.clear")}
              className="search-clear"
              onClick={() => { search(""); inputRef.current?.focus(); }}
              type="button"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        <button className="archive-search-submit" disabled={!input.trim()} type="submit">
          {t("sp.submit2")} <Icon name="arrow-right" size={18} />
        </button>
      </form>

      <div className="search-suggestions">
        <span>{t("sp.suggest")}</span>
        {recommendations[lang].map((item) => (
          <button key={item} onClick={() => search(item)} type="button">{item}</button>
        ))}
      </div>

      {!query && (
        <section className="search-start" aria-labelledby="search-start-heading">
          <div className="search-section-heading">
            <h2 id="search-start-heading">{t("sp.startHeading")}</h2>
            <span>{t("sp.startSub")}</span>
          </div>
          <div className="search-directory">
            {categoryDefs.map((category, index) => (
              <Link className="search-directory-item" key={category.key} to={category.key === "lectures" ? "/lectures" : "/graph"}>
                <div className="search-directory-top"><Icon name={category.icon} size={25} /><span>0{index + 1}</span></div>
                <h3>{t(category.titleKey)}</h3>
                <p>{t(category.descKey)}</p>
                <span className="search-directory-link">{t("sp.startExplore")} <Icon name="arrow-right" size={16} /></span>
              </Link>
            ))}
          </div>
          <p className="search-footnote">{t("sp.footnote")}</p>
        </section>
      )}

      <div className="search-results" aria-busy={loading}>
        {loading && (
          <div className="search-state" role="status">
            <span className="search-loading-mark" aria-hidden="true" />
            <h2>{t("sp.searching", { q: query })}</h2>
            <p>{t("sp.searchingHint")}</p>
          </div>
        )}

        {error && (
          <div className="search-state search-state--error" role="alert">
            <span className="search-state-icon"><Icon name="search" size={26} /></span>
            <h2>{t("sp.errTitle")}</h2>
            <p>{t("sp.errDesc")}</p>
            <button className="search-state-action" onClick={() => setRetryVersion((version) => version + 1)} type="button">{t("sp.retry")}</button>
          </div>
        )}

        {results && (
          <>
            <div className="search-results-heading" ref={resultsHeadingRef}>
              <h2>{t("sp.resultsTitle", { q: query })}</h2>
              <span role="status">{t("sp.found")}<strong>{total}</strong>{t("sp.foundSuffix")}</span>
            </div>
            <div className="search-filters" role="group" aria-label={t("sp.filterGroup")}>
              <button aria-pressed={filter === "all"} onClick={() => selectCategory("all")} type="button">{t("sp.filterAll")} <span className="search-filter-count">{total}</span></button>
              {categoryDefs.map((category) => (
                <button aria-pressed={filter === category.key} key={category.key} onClick={() => selectCategory(category.key)} type="button">
                  {t(category.titleKey)} <span className="search-filter-count">{results[category.key].length}</span>
                </button>
              ))}
            </div>

            {visibleCount === 0 ? (
              <div className="search-state" role="status">
                <span className="search-state-icon"><Icon name="search" size={28} /></span>
                <h2>{total === 0 ? t("sp.noneTotal") : t("sp.noneInCat")}</h2>
                <p>{total === 0 ? t("sp.noneTotalHint") : t("sp.noneCatHint")}</p>
                {total > 0 && <button className="search-state-action" onClick={() => selectCategory("all")} type="button">{t("sp.viewAll")}</button>}
              </div>
            ) : (
              <div className="search-result-groups">
                {categoryDefs.filter((category) => filter === "all" || filter === category.key).map((category) => {
                  const items = resultItems(results, category.key, { lang, name, pick });
                  if (!items.length) return null;
                  return (
                    <section className="search-result-group" key={category.key} aria-labelledby={`search-group-${category.key}`}>
                      <div className="search-group-heading">
                        <h3 id={`search-group-${category.key}`}><Icon name={category.icon} size={18} />{t(category.titleKey)}</h3>
                        <span>{items.length} {t("sp.countSuffix")}</span>
                      </div>
                      <div className="search-result-list">
                        {items.map((item) => (
                          <Link className="search-result-item" key={item.to} to={item.to}>
                            <div className="search-result-copy">
                              <div className="search-result-meta">
                                <span className="search-result-type">{t(category.titleKey)}</span>
                                {item.meta && <span>{item.meta}</span>}
                              </div>
                              <h4 className="search-result-title"><Highlight text={item.label} query={query} /></h4>
                              {item.description && <p><Highlight text={excerpt(item.description, query)} query={query} /></p>}
                            </div>
                            <Icon className="search-result-arrow" name="arrow-right" size={19} />
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

type Localizers = {
  lang: "zh" | "en";
  name: (zhName: string, enName?: string | null) => string;
  pick: <T>(zhValue: T | null | undefined, enValue?: T | null) => T | null | undefined;
};

function resultItems(results: SearchResults, category: CategoryKey, { lang, name, pick }: Localizers): ResultItem[] {
  switch (category) {
    case "lectures": return results.lectures.map((item) => ({
      label: `${lang === "en" ? "Lecture" : "第"}${item.number}${lang === "en" ? ": " : "讲 "}${name(item.title, item.title_en)}`,
      meta: name(item.unit ?? "", item.unit_en),
      description: (pick(item.excerpt, item.excerpt_en) ?? "") as string, to: `/lectures/${item.id}`,
    }));
    case "concepts": return results.concepts.map((item) => ({
      label: name(item.name, item.english_name),
      meta: [item.english_name, item.name, item.category].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(" · "),
      description: (pick(item.excerpt, item.excerpt_en) ?? "") as string, to: `/graph?node=concept:${item.id}`,
    }));
    case "entities": return results.entities.map((item) => ({
      label: name(item.name, item.english_name),
      meta: [item.english_name, item.name].filter(Boolean).join(" · "),
      description: (pick(item.excerpt, item.excerpt_en) ?? "") as string, to: `/graph?node=entity:${item.id}`,
    }));
  }
}

function excerpt(value: string, query: string) {
  const original = value.replace(/\s+/g, " ").trim();
  const plain = original.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[\[(.+?)\]\]/g, "$1").replace(/[#*_>`]/g, "");
  const needle = query.toLocaleLowerCase();
  // Keep the source text when removing Markdown would erase the matched
  // keyword itself, such as an underscore or the destination of a link.
  const text = !plain.toLocaleLowerCase().includes(needle) && original.toLocaleLowerCase().includes(needle) ? original : plain;
  const matchIndex = text.toLocaleLowerCase().indexOf(needle);
  const start = Math.max(0, matchIndex - 30);
  const end = start + 140;
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${text.length > end ? "…" : ""}`;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const index = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (!query || index < 0) return <>{text}</>;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
}
