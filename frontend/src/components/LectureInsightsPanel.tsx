import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";

import type { Concept, Entity } from "../types";
import { useLang } from "../i18n";
import Icon from "./Icon";

type InsightTab = "concepts" | "entities";

export default function LectureInsightsPanel({ lectureId, concepts, entities }: {
  lectureId: number;
  concepts: Concept[];
  entities: Entity[];
}) {
  const { t, name, pick } = useLang();
  const pickText = (zh?: string | null, en?: string | null) => pick(zh, en) || zh || "";
  const [selection, setSelection] = useState<{ lectureId: number; tab: InsightTab } | null>(null);
  const tabRefs = useRef<Partial<Record<InsightTab, HTMLButtonElement | null>>>({});
  const tabs = ([
    { id: "concepts", label: t("insights.tabConcepts"), count: concepts.length },
    { id: "entities", label: t("insights.tabEntities"), count: entities.length },
  ] as const).filter((tab) => tab.count > 0);
  const activeTab = selection?.lectureId === lectureId && tabs.some((tab) => tab.id === selection.tab)
    ? selection.tab : tabs[0]?.id;
  const panelId = `lecture-insights-${lectureId}`;

  useEffect(() => { setSelection(null); }, [lectureId]);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const tab = tabs[next].id;
    setSelection({ lectureId, tab });
    tabRefs.current[tab]?.focus();
  }

  if (!activeTab) return null;

  return (
    <section className="article-insights" aria-labelledby={panelId}>
      <header className="article-insights-head">
        <div>
          <div className="eyebrow">{t("insights.eyebrow")}</div>
          <h2 id={panelId}>{t("insights.title")}</h2>
          <p className="muted">{t("insights.sub")}</p>
        </div>
        <Link className="action-link insight-overview-link" to={`/graph?lectureId=${lectureId}`}>
          <Icon name="graph" size={15} /> {t("insights.graphLink")}
        </Link>
      </header>

      <div className="insight-tabs" role="tablist" aria-label={t("insights.title")}>
        {tabs.map((tab, index) => (
          <button key={tab.id} type="button" role="tab"
            ref={(element) => { tabRefs.current[tab.id] = element; }}
            id={`${panelId}-tab-${tab.id}`} aria-controls={`${panelId}-${tab.id}`}
            aria-selected={activeTab === tab.id} tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setSelection({ lectureId, tab: tab.id })}
            onKeyDown={(event) => handleTabKeyDown(event, index)}>
            {tab.label}<span>{tab.count}</span>
          </button>
        ))}
      </div>

      {concepts.length > 0 && (
        <div className="insight-section" id={`${panelId}-concepts`} role="tabpanel"
          aria-labelledby={`${panelId}-tab-concepts`} hidden={activeTab !== "concepts"} tabIndex={0}>
          <div className="insight-section-note">{t("insights.conceptNote")}</div>
          <div className="stack">
            {concepts.map((concept, index) => (
              <article className="insight-card insight-card--idea" key={`${lectureId}-${concept.id}`}>
                <div className="insight-card-head">
                  <span className="insight-card-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{name(concept.name, concept.english_name)}</h3>
                  {concept.category && <span className="article-meta-chip">{concept.category}</span>}
                </div>
                {concept.english_name && <div className="meta">{name(concept.english_name, concept.name)}</div>}
                <p>{pickText(concept.excerpt, concept.excerpt_en)}</p>
                <div className="insight-card-actions">
                  <Link className="action-link" aria-label={`${t("insights.locateAria")}${name(concept.name, concept.english_name)}`}
                    to={`/graph?node=concept:${concept.id}`}>{t("insights.locate")}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {entities.length > 0 && (
        <div className="insight-section" id={`${panelId}-entities`} role="tabpanel"
          aria-labelledby={`${panelId}-tab-entities`} hidden={activeTab !== "entities"} tabIndex={0}>
          <div className="insight-section-note">{t("insights.entityNote")}</div>
          <div className="insight-entity-group">
            <h3 className="insight-entity-type">{t("insights.entitiesLabel")}<span>{entities.length}</span></h3>
            <div className="insight-entity-chips">
              {entities.map((entity) => (
                <Link className="insight-entity-chip" key={entity.id} title={(pickText(entity.excerpt, entity.excerpt_en) ?? undefined)}
                  aria-label={`${t("insights.exploreAria")}${name(entity.name, entity.english_name)}`}
                  to={`/graph?node=entity:${entity.id}`}>
                  {name(entity.name, entity.english_name)}<Icon name="arrow-right" size={13} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      <p className="insight-source-note">{t("insights.sourceNote")}</p>
    </section>
  );
}
