import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";

import Icon from "./Icon";
import { useLang } from "../i18n";
import "../styles/reading-toolbar.css";

interface Props {
  catalogHref: string;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  contentRef: RefObject<HTMLDivElement>;
  contentReady?: boolean;
  articleId?: number;
  articleTitle?: string;
}

interface ReadingMetrics {
  contentTop: number;
  contentHeight: number;
  viewportHeight: number;
  readingInset: number;
}

interface ReadingAnchor {
  articleId?: number;
  content: HTMLDivElement;
  element: HTMLElement;
  fontSize: number;
  ratio: number;
  gap: number;
}

function captureReadingAnchor(content: HTMLDivElement, toolbar: HTMLDivElement, fontSize: number, articleId?: number): ReadingAnchor | null {
  const line = toolbar.getBoundingClientRect().bottom + 8;
  const bounds = content.getBoundingClientRect();
  if (line >= window.innerHeight || bounds.top > line || bounds.bottom <= line) return null;

  let anchor: ReadingAnchor | null = null;
  let selectedHeight = Infinity;
  let nearestGap = Infinity;
  // Only an explicit font-size action scans text blocks. Prefer the smallest
  // block spanning the reading line, e.g. a paragraph inside a list item.
  for (const element of content.querySelectorAll<HTMLElement>("p, h1, h2, h3, h4, h5, h6, li, pre, blockquote, table")) {
    const rect = element.getBoundingClientRect();
    if (rect.height <= 0 || rect.bottom <= line) continue;
    if (rect.top <= line && rect.height < selectedHeight) {
      selectedHeight = rect.height;
      anchor = { articleId, content, element, fontSize, ratio: (line - rect.top) / rect.height, gap: 0 };
    } else if (selectedHeight === Infinity && rect.top > line && rect.top - line < nearestGap) {
      nearestGap = rect.top - line;
      anchor = { articleId, content, element, fontSize, ratio: 0, gap: nearestGap };
    }
  }
  return anchor;
}

// Position within the original text's scrollable range, not a claim that the
// text has been read. The range ends when the last line enters the viewport.
export function readingPosition(scrollY: number, metrics: ReadingMetrics): number | null {
  const { contentTop, contentHeight, viewportHeight, readingInset } = metrics;
  if (contentHeight <= 0 || viewportHeight <= readingInset) return null;
  const start = contentTop - readingInset;
  const end = contentTop + contentHeight - viewportHeight;
  if (end <= start) return scrollY >= end ? 100 : 0;
  return Math.round(Math.min(1, Math.max(0, (scrollY - start) / (end - start))) * 100);
}

export default function ReadingToolbar({
  catalogHref,
  fontSize,
  onFontSizeChange,
  contentRef,
  contentReady = true,
  articleId,
  articleTitle,
}: Props) {
  const { t } = useLang();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const pendingAnchor = useRef<ReadingAnchor | null>(null);
  const [position, setPosition] = useState<{ articleId?: number; value: number | null }>({ articleId, value: null });
  const progress = contentReady && position.articleId === articleId ? position.value : null;

  useEffect(() => {
    const content = contentRef.current;
    const toolbar = toolbarRef.current;
    if (!contentReady || pendingAnchor.current?.articleId !== articleId || pendingAnchor.current?.content !== content) pendingAnchor.current = null;
    setPosition({ articleId, value: null });
    if (!contentReady || !content || !toolbar) return;

    let active = true;
    let frame: number | null = null;
    let metrics: ReadingMetrics | null = null;
    let needsMeasure = true;

    function update() {
      frame = null;
      if (!active) return;
      const anchor = pendingAnchor.current;
      if (anchor?.fontSize === fontSize) {
        pendingAnchor.current = null;
        if (content!.contains(anchor.element)) {
          const bounds = anchor.element.getBoundingClientRect();
          const line = toolbar!.getBoundingClientRect().bottom + 8;
          const target = Math.max(0, window.scrollY + bounds.top + bounds.height * anchor.ratio - anchor.gap - line);
          if (bounds.height > 0 && Math.abs(target - window.scrollY) > .5) {
            window.scrollTo({ top: target, left: window.scrollX, behavior: "instant" });
          }
        }
      }
      if (needsMeasure) {
        const bounds = content!.getBoundingClientRect();
        const stickyTop = Number.parseFloat(window.getComputedStyle(toolbar!).top) || 0;
        metrics = {
          contentTop: bounds.top + window.scrollY,
          contentHeight: bounds.height,
          viewportHeight: window.innerHeight,
          readingInset: stickyTop + toolbar!.offsetHeight,
        };
        needsMeasure = false;
      }
      const value = metrics ? readingPosition(window.scrollY, metrics) : null;
      setPosition((previous) => previous.articleId === articleId && previous.value === value ? previous : { articleId, value });
    }

    function schedule(measure = false) {
      if (!active) return;
      needsMeasure = needsMeasure || measure;
      if (frame === null) frame = window.requestAnimationFrame(update);
    }

    const onScroll = () => schedule();
    const onResize = () => schedule(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    observer?.observe(content);
    observer?.observe(toolbar);
    // This local layout also changes when the mobile directory opens above
    // the text. Observing it keeps the cached document offset correct.
    const layout = content.closest(".reading-layout");
    if (layout) observer?.observe(layout);
    document.fonts?.addEventListener("loadingdone", onResize);
    schedule(true);

    return () => {
      active = false;
      if (frame !== null) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.fonts?.removeEventListener("loadingdone", onResize);
    };
  }, [articleId, articleTitle, contentReady, contentRef, fontSize]);

  function changeFontSize(size: number) {
    const content = contentRef.current;
    const toolbar = toolbarRef.current;
    pendingAnchor.current = size !== fontSize && contentReady && content && toolbar
      ? captureReadingAnchor(content, toolbar, size, articleId)
      : null;
    onFontSizeChange(size);
  }

  return (
    <div className="archive-reading-toolbar" ref={toolbarRef} aria-label={t("toolbar.label")}>
      <div className="archive-reading-toolbar-actions">
        <div className="archive-reading-toolbar-context">
          <Link className="reading-back archive-reading-back" to={catalogHref}>
            <Icon name="arrow-right" size={15} className="archive-reading-back-arrow" />
            {t("toolbar.backCatalog")}
          </Link>
          {articleTitle && <span className="archive-reading-toolbar-title" title={articleTitle}>{articleTitle}</span>}
        </div>
        <div className="archive-reading-fonts" role="group" aria-label={t("toolbar.fontGroup")}>
          <span aria-hidden="true">{t("toolbar.font")}</span>
          <button type="button" aria-label={t("toolbar.fontSmaller")} disabled={fontSize <= 16} onClick={() => changeFontSize(Math.max(16, fontSize - 2))}>A−</button>
          <output aria-live="polite" aria-label={t("toolbar.fontCurrent")}>{fontSize}</output>
          <button type="button" aria-label={t("toolbar.fontBigger")} disabled={fontSize >= 22} onClick={() => changeFontSize(Math.min(22, fontSize + 2))}>A+</button>
        </div>
      </div>
      <div className="archive-reading-position-slot">
        {progress !== null && (
          <div className="archive-reading-position">
            <span>{t("toolbar.position")}</span>
            <div
              className="archive-reading-position-track"
              role="progressbar"
              aria-label={t("toolbar.position")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-valuetext={`${t("toolbar.positionText")}${progress}%`}
            ><span style={{ transform: `scaleX(${progress / 100})` }} /></div>
            <span className="archive-reading-position-value" aria-hidden="true">{progress}%</span>
          </div>
        )}
      </div>
    </div>
  );
}
