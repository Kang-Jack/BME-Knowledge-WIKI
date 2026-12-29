import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { api } from "../api/client";
import GraphView from "../components/GraphView";
import LectureTOC from "../components/LectureTOC";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { Concept, Entity, Graph, LectureSummary } from "../types";
import { relationLabel, typeLabel } from "../utils/labels";
import "../styles/exploration.css";
import "../styles/graph.css";

const emptyGraph: Graph = { nodes: [], edges: [] };
type NodeDetail = (Concept & { nodeType: "concept" }) | (Entity & { nodeType: "entity" });

function parseId(value: string): number | undefined {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : undefined;
}

export default function GraphPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang, name, pick } = useLang();
  const lectureParam = searchParams.get("lectureId");
  const nodeParam = searchParams.get("node");
  const validNode = nodeParam === null || (/^(lecture|concept|entity):\d+$/.test(nodeParam) && parseId(nodeParam.split(":")[1]) !== undefined);
  const lectureId = lectureParam === null ? undefined : parseId(lectureParam);
  const routeError = lectureParam !== null && lectureId === undefined
    ? t("gp.badLecture")
    : !validNode ? t("gp.badNode") : "";
  const scope = lectureId === undefined ? "global" : `lecture:${lectureId}`;
  const [request, setRequest] = useState<{ scope: string; graph: Graph; loading: boolean; error: string }>({
    scope: "", graph: emptyGraph, loading: true, error: "",
  });
  const [lectures, setLectures] = useState<LectureSummary[]>([]);
  const [detail, setDetail] = useState<NodeDetail | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (routeError) return;
    let active = true;
    setRequest({ scope, graph: emptyGraph, loading: true, error: "" });
    api.graph(lectureId)
      .then((graph) => {
        if (active) setRequest({ scope, graph, loading: false, error: "" });
      })
      .catch(() => {
        if (active) setRequest({ scope, graph: emptyGraph, loading: false, error: t("gp.loadError") });
      });
    return () => { active = false; };
  }, [lectureId, scope, retry, routeError, t]);

  const data = request.scope === scope ? request.graph : emptyGraph;
  const loading = !routeError && (request.scope !== scope || request.loading);
  const error = routeError || (request.scope === scope ? request.error : "");
  // Global mode with a linked node focuses on that node and its neighbors.
  const graph = useMemo(() => {
    if (lectureId !== undefined || !nodeParam) return data;
    const included = new Set([nodeParam]);
    for (const edge of data.edges) {
      if (edge.source === nodeParam) included.add(edge.target);
      if (edge.target === nodeParam) included.add(edge.source);
    }
    return {
      nodes: data.nodes.filter((node) => included.has(node.id)),
      edges: data.edges.filter((edge) => included.has(edge.source) && included.has(edge.target)),
    };
  }, [lectureId, data, nodeParam]);
  const selected = nodeParam !== null && validNode
    ? graph.nodes.find((node) => node.id === nodeParam) ?? graph.nodes[0] ?? null
    : graph.nodes[0] ?? null;
  const lecture = lectures.find((item) => item.id === lectureId);
  const relations = selected ? graph.edges.flatMap((edge) => {
    if (edge.source !== selected.id && edge.target !== selected.id) return [];
    const other = graph.nodes.find((node) => node.id === (edge.source === selected.id ? edge.target : edge.source));
    return other ? [{ edge, other }] : [];
  }) : [];

  useEffect(() => {
    let active = true;
    setDetail(null);
    if (selected?.type === "concept") {
      api.concept(selected.raw_id).then((row) => { if (active) setDetail({ ...row, nodeType: "concept" }); }).catch(() => {});
    } else if (selected?.type === "entity") {
      api.entity(selected.raw_id).then((row) => { if (active) setDetail({ ...row, nodeType: "entity" }); }).catch(() => {});
    }
    return () => { active = false; };
  }, [selected?.type, selected?.raw_id]);

  function handleSelectLecture(id: number) {
    setSearchParams({ lectureId: String(id) });
  }

  function handleSelectNode(node: { id: string }) {
    const next = new URLSearchParams();
    if (lectureId !== undefined) next.set("lectureId", String(lectureId));
    next.set("node", node.id);
    setSearchParams(next, { replace: true });
  }

  function resetSelection() {
    setSearchParams(lectureId !== undefined ? { lectureId: String(lectureId) } : {});
  }

  const displayName = (node: { name: string; name_en?: string | null }) => name(node.name, node.name_en);

  return (
    <div className="page-with-toc exploration-page graph-page">
      <LectureTOC currentLectureId={lectureId} onSelect={handleSelectLecture} onLoad={setLectures} />
      <div className="toc-page-main">
        <section className="page-title">
          <div>
            <div className="eyebrow">{t("gp.eyebrow")}</div>
            <h1>{t("gp.title")}</h1>
            <div className="muted">{t("gp.subtitle")}</div>
          </div>
          <div className="metric-card" aria-label={`${graph.nodes.length} ${t("gp.statNodes")}, ${graph.edges.length} ${t("gp.statEdges")}`}>
            <strong>{loading ? "—" : graph.nodes.length}</strong>
            <span>{t("gp.statNodes")} · {loading ? "—" : graph.edges.length} {t("gp.statEdges")}</span>
          </div>
        </section>

        {!error && (
          <div className="exploration-context">
            <div>
              <span>{lectureId === undefined ? t("gp.scopeGlobal") : name(lecture?.unit ?? "", lecture?.unit_en) || t("gp.scopeCurrentLecture")}</span>
              <strong>{lectureId === undefined
                ? t("gp.scopeGlobalDesc")
                : (lecture ? name(lecture.title, lecture.title_en) : data.nodes.find((node) => node.id === `lecture:${lectureId}`)?.name ?? (loading ? t("gp.readingLecture") : t("gp.lectureNotFound")))}</strong>
            </div>
            {lectureId !== undefined && <Link className="action-link" to={`/lectures/${lectureId}`}>{t("gp.readLecture")}</Link>}
            {lectureId !== undefined && <Link className="action-link" to="/graph">{t("gp.backGlobal")}</Link>}
          </div>
        )}

        {loading && <div className="state-panel" role="status">{t("gp.loading")}</div>}
        {error && <div className="state-panel error-state" role="alert"><p>{error}</p><button type="button" className="reading-action" onClick={routeError ? resetSelection : () => setRetry((value) => value + 1)}>{routeError ? t("gp.reselectLecture") : t("gp.retry")}</button></div>}
        {!loading && !error && graph.nodes.length === 0 && <div className="state-panel">{t("gp.noData")}</div>}

        {!loading && !error && graph.nodes.length > 0 && (
          <>
            <div className="exploration-toolbar">
              <label><span>{t("gp.pickNode")}</span><select aria-label={t("gp.title")} value={selected?.id ?? ""} onChange={(event) => { const node = graph.nodes.find((item) => item.id === event.target.value); if (node) handleSelectNode(node); }}>
                {!selected && <option value="">{t("gp.pickNodeEmpty")}</option>}
                {graph.nodes.map((node) => <option key={node.id} value={node.id}>{typeLabel(node.type, lang)} · {displayName(node)}</option>)}
              </select></label>
              <span className="muted">{t("gp.nodeHint2")}</span>
            </div>
            <section className="layout-two graph-layout">
              <div className="panel graph-stage">
                <div className="graph-stage-heading"><span><Icon name="graph" size={17} />{t("gp.title")}</span><small>{t("gp.hint")}</small></div>
                <GraphView graph={graph} selectedNodeId={selected?.id} onSelect={handleSelectNode} className="graph-canvas" height="100%" />
                <div className="graph-selection-note" aria-live="polite"><span>{t("gp.selected")}</span><strong>{selected ? displayName(selected) : t("gp.selectPrompt")}</strong></div>
              </div>
              <aside className={`panel exploration-detail graph-record graph-record--${selected?.type ?? "empty"}`} aria-labelledby={selected ? "graph-record-title" : undefined}>
                {selected ? (
                  <>
                    <div className="graph-record-heading"><span className="eyebrow">{t("gp.record")}</span><span className="graph-type-label">{typeLabel(selected.type, lang)}</span></div>
                    <h2 id="graph-record-title">{displayName(selected)}</h2>
                    {detail && (
                      <div className="graph-record-meta">
                        {detail.english_name && <div className="meta">{lang === "en" ? detail.name : detail.english_name}</div>}
                        {detail.nodeType === "concept" ? detail.category && <span className="article-meta-chip">{detail.category}</span> : detail.etype && <span className="article-meta-chip">{typeLabel(detail.etype, lang)}</span>}
                        {pick(detail.excerpt, detail.excerpt_en) && <p className="graph-record-excerpt">{pick(detail.excerpt, detail.excerpt_en)}</p>}
                      </div>
                    )}
                    <div className="exploration-detail-actions">
                      {selected.type === "lecture" && <Link className="graph-record-action" to={`/lectures/${selected.raw_id}`}><Icon name="book" size={16} />{t("gp.readLecture")}<Icon name="arrow-right" size={16} /></Link>}
                      {selected.type === "lecture" && <button type="button" className="graph-record-action" onClick={() => handleSelectLecture(selected.raw_id)}><Icon name="graph" size={16} />{t("gp.focusGraph")}</button>}
                    </div>
                    <div className="graph-relations-heading"><h3>{t("gp.relations")} <span>{relations.length}</span></h3><span>{t("gp.relationsHint")}</span></div>
                    <div className="stack graph-relations-stack" role="region" aria-label={`${displayName(selected)}${t("gp.relationRegion")}`} tabIndex={0}>
                      {relations.length === 0 && <p className="muted">{t("gp.noRelations")}</p>}
                      {relations.map(({ edge, other }, index) => (
                        <button type="button" key={`${edge.source}-${edge.target}-${edge.relation_type}-${index}`} className="graph-relation-row" onClick={() => handleSelectNode(other)}>
                          <span className="graph-relation-meta"><span>{relationLabel(edge.relation_type, lang)}</span><span>{edge.source === selected.id ? t("gp.dirTo") : t("gp.dirFrom")} · {typeLabel(other.type, lang)}</span></span>
                          <span className="graph-relation-target"><strong>{displayName(other)}</strong><Icon name="arrow-right" size={16} /></span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : <div className="muted">{t("gp.pickToExplore")}</div>}
              </aside>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
