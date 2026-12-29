import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";

import { echarts } from "./chartRegistry";
import { useLang } from "../i18n";
import type { Graph, GraphNode } from "../types";

const categoryDefs = [
  { key: "lecture", symbol: "roundRect", color: "#8f4b35" },
  { key: "concept", symbol: "diamond", color: "#3d6b63" },
  { key: "entity", symbol: "circle", color: "#4a5e6a" },
];

const symbols: Record<string, string> = {
  lecture: "roundRect",
  concept: "diamond",
  entity: "circle",
};

export const relationColors: Record<string, string> = {
  covers: "#a44c38",
  mentions: "#4a5e6a",
  related: "#9f8f72",
};

export default function GraphView({
  graph,
  selectedNodeId,
  onSelect,
  onInteract,
  className,
  height = 620,
}: {
  graph: Graph;
  selectedNodeId?: string;
  onSelect: (node: GraphNode) => void;
  onInteract?: () => void;
  className?: string;
  height?: number | string;
}) {
  const { t, lang, name } = useLang();
  const categories = categoryDefs.map((item) => ({ ...item, name: t(`graph.cat.${item.key}`) }));
  const chartRef = useRef<ReactEChartsCore>(null);
  const [reduceMotion, setReduceMotion] = useState(() => typeof window !== "undefined"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const quietLayout = !reduceMotion;
  // Selection is an emphasis action: changing the current node must not
  // restart the force layout or reset zoom / dragged positions.
  const option = useMemo(() => {
    const degrees = new Map<string, number>();
    for (const edge of graph.edges) {
      degrees.set(edge.source, (degrees.get(edge.source) ?? 0) + 1);
      degrees.set(edge.target, (degrees.get(edge.target) ?? 0) + 1);
    }
    return {
      animation: quietLayout,
      animationDurationUpdate: 220,
      color: categories.map((item) => item.color),
      tooltip: {
        confine: true,
        backgroundColor: "#141d21",
        borderColor: "#2a3a40",
        borderWidth: 1,
        textStyle: { color: "#f0eadb", fontSize: 12 },
      },
      legend: [
        {
          top: 0,
          bottom: "auto",
          data: categories.map((item) => ({ name: item.name, icon: item.symbol })),
          itemHeight: 10,
          itemWidth: 10,
          textStyle: { color: "#667068", fontSize: 11 },
        },
      ],
      series: [
        {
          id: "knowledge-graph",
          type: "graph",
          layout: "force",
          roam: true,
          draggable: true,
          categories: categories.map((item) => ({ name: item.name, itemStyle: { color: item.color } })),
          top: 44,
          bottom: 28,
          left: 24,
          right: 64,
          force: { repulsion: 80, edgeLength: [36, 64], gravity: 0.18, friction: 0.55, layoutAnimation: quietLayout },
          label: {
            show: true,
            position: "right",
            formatter: "{b}",
            fontSize: 11,
            color: "#56635b",
            width: 96,
            overflow: "truncate",
          },
          labelLayout: { hideOverlap: true },
          lineStyle: {
            color: "#9f8f72",
            opacity: 0.72,
            width: 1.4,
            curveness: 0.12,
          },
          emphasis: {
            focus: "adjacency",
            scale: 1.4,
            label: { show: true, color: "#35483e", fontSize: 12, fontWeight: 600, backgroundColor: "#f8f5ecee", padding: [3, 5], borderRadius: 2 },
            itemStyle: { borderColor: "#8f4b35", borderWidth: 3 },
            lineStyle: { opacity: 1, width: 2.4 },
          },
          data: graph.nodes.map((node) => ({
            id: node.id,
            name: name(node.name, node.name_en),
            category: node.category,
            symbol: symbols[node.type] ?? "circle",
            symbolSize: 16 + Math.min(Math.sqrt(degrees.get(node.id) ?? 0) * 2, 10),
            itemStyle: {
              borderColor: "#f3efe6",
              borderWidth: 1,
            },
          })),
          links: graph.edges.map((edge) => ({
            source: edge.source,
            target: edge.target,
            label: { show: false, formatter: edge.relation_type },
            lineStyle: {
              curveness: 0.12,
              color: relationColors[edge.relation_type] ?? "#9f8f72",
              opacity: edge.relation_type === "related" ? 0.5 : 0.85,
              width: edge.relation_type === "related" ? 1 : 1.5,
            },
          })),
        },
      ],
      media: [
        {
          query: { maxWidth: 480 },
          option: { series: [{ id: "knowledge-graph", force: { repulsion: 45, edgeLength: [24, 40] } }] },
        },
        {
          option: { series: [{ id: "knowledge-graph", force: { repulsion: 80, edgeLength: [36, 64] } }] },
        },
      ],
    };
  }, [graph, quietLayout, lang]);

  const highlightSelection = useCallback((chart: ReturnType<ReactEChartsCore["getEchartsInstance"]>) => {
    chart.dispatchAction({ type: "downplay", seriesIndex: 0 });
    const dataIndex = graph.nodes.findIndex((node) => node.id === selectedNodeId);
    if (dataIndex >= 0) {
      chart.dispatchAction({ type: "highlight", seriesIndex: 0, dataIndex });
    }
  }, [graph, selectedNodeId]);

  useEffect(() => {
    const chart = chartRef.current?.getEchartsInstance();
    if (chart) highlightSelection(chart);
  }, [highlightSelection]);

  return (
    <section className={className ? `panel graph-view ${className}` : "panel graph-view"}>
      <ReactEChartsCore
        ref={chartRef}
        echarts={echarts}
        option={option}
        style={{ height }}
        onChartReady={highlightSelection}
        onEvents={{
          graphroam: () => onInteract?.(),
          legendselectchanged: () => onInteract?.(),
          // ECharts does not forward node drag events, but a drag begins with a
          // node press. Do not treat programmatic highlight/downplay as input.
          mousedown: (params: { dataType?: string }) => {
            if (params.dataType === "node") onInteract?.();
          },
          click: (params: { dataType?: string; data?: { id?: string } }) => {
            if (params.dataType !== "node" || !params.data?.id) return;
            const node = graph.nodes.find((item) => item.id === params.data?.id);
            if (node) onSelect(node);
          },
        }}
      />
      <div className="graph-edge-legend" aria-label={t("graph.legend.lines")}>
        <span className="graph-edge-legend-title">{t("graph.legend.lines")}</span>
        <span className="graph-edge-legend-item"><i style={{ background: relationColors.covers }} />{t("graph.legend.covers")}</span>
        <span className="graph-edge-legend-item"><i style={{ background: relationColors.mentions }} />{t("graph.legend.mentions")}</span>
        <span className="graph-edge-legend-item"><i className="thin" style={{ background: relationColors.related }} />{t("graph.legend.related")}</span>
        <span className="graph-edge-legend-hint">{t("graph.legend.hint")}</span>
      </div>
    </section>
  );
}
