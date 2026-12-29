import { useEffect, useId, useRef, useState } from "react";

import { api } from "../api/client";
import { useLang } from "../i18n";
import type { LectureSummary } from "../types";
import Icon from "./Icon";
import "../styles/reading.css";

interface Props {
  currentLectureId?: number;
  onSelect: (id: number) => void;
  onLoad?: (items: LectureSummary[]) => void;
}

interface UnitGroup {
  unit: string;
  unitEn?: string | null;
  lectures: LectureSummary[];
}

function groupByUnit(lectures: LectureSummary[], otherLabel: string): UnitGroup[] {
  const groups = new Map<string, LectureSummary[]>();
  for (const lecture of lectures) {
    const unit = lecture.unit ?? otherLabel;
    if (!groups.has(unit)) groups.set(unit, []);
    groups.get(unit)!.push(lecture);
  }
  return Array.from(groups, ([unit, items]) => ({ unit, unitEn: items[0]?.unit_en, lectures: items }));
}

export default function LectureTOC({ currentLectureId, onSelect, onLoad }: Props) {
  const { t, name } = useLang();
  const [groups, setGroups] = useState<UnitGroup[]>([]);
  const [openUnits, setOpenUnits] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 900px)").matches);
  const activeRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pendingRevealRef = useRef<{ lectureId: number; unit: string } | null>(null);
  const tocId = useId();

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const update = () => { setIsMobile(media.matches); setMobileOpen(false); };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    api.lectureToc()
      .then((items) => {
        if (!active) return;
        const grouped = groupByUnit(items, t("toc.other"));
        setGroups(grouped);
        setOpenUnits(new Set(grouped[0] ? [grouped[0].unit] : []));
        onLoad?.(items);
      })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry, onLoad]);

  useEffect(() => {
    const current = groups.find((group) => group.lectures.some((lecture) => lecture.id === currentLectureId));
    if (!current || currentLectureId === undefined) {
      pendingRevealRef.current = null;
      return;
    }
    pendingRevealRef.current = { lectureId: currentLectureId, unit: current.unit };
    setOpenUnits((previous) => previous.has(current.unit) ? previous : new Set([...previous, current.unit]));
  }, [currentLectureId, groups]);

  useEffect(() => {
    setMobileOpen(false);
    if (isMobile && contentRef.current?.contains(document.activeElement)) toggleRef.current?.focus({ preventScroll: true });
  }, [currentLectureId, isMobile]);

  useEffect(() => {
    // Wait for the selected unit's DOM to open. Manually expanding another
    // unit must preserve the reader's directory scroll position.
    const pending = pendingRevealRef.current;
    if (!pending || pending.lectureId !== currentLectureId || !openUnits.has(pending.unit)) return;
    const content = contentRef.current;
    const active = activeRef.current;
    if (!content || !active || (isMobile && !mobileOpen)) return;
    pendingRevealRef.current = null;
    const itemRect = active.getBoundingClientRect();
    const contentRect = content.getBoundingClientRect();
    if (itemRect.top < contentRect.top) content.scrollTop -= contentRect.top - itemRect.top + 12;
    else if (itemRect.bottom > contentRect.bottom) content.scrollTop += itemRect.bottom - contentRect.bottom + 12;
  }, [currentLectureId, groups, openUnits, isMobile, mobileOpen]);

  function toggleUnit(unit: string) {
    setOpenUnits((previous) => {
      const next = new Set(previous);
      if (next.has(unit)) next.delete(unit);
      else next.add(unit);
      return next;
    });
  }

  function closeMobileDirectory() {
    setMobileOpen(false);
    if (isMobile && contentRef.current?.contains(document.activeElement)) toggleRef.current?.focus({ preventScroll: true });
  }

  return (
    <aside className="article-toc archive-toc" aria-label={t("toc.title")}>
      <div className="toc-desktop-heading"><Icon name="book" size={18} /><span>{t("toc.title")}</span></div>
      <button ref={toggleRef} type="button" className="toc-mobile-toggle" aria-expanded={mobileOpen} aria-controls={tocId} onClick={() => setMobileOpen((open) => !open)}>
        <span><Icon name="book" size={18} /> {t("toc.title")}</span>
        <span>{mobileOpen ? t("toc.collapse") : t("toc.expand")}<Icon name="chevron-down" size={16} className={mobileOpen ? "toc-chevron is-open" : "toc-chevron"} /></span>
      </button>
      <div id={tocId} className="toc-content" ref={contentRef} hidden={isMobile && !mobileOpen} onKeyDown={(event) => {
        if (event.key === "Escape" && isMobile && mobileOpen) {
          event.preventDefault();
          closeMobileDirectory();
        }
      }}>
        {loading ? <div className="toc-status" role="status">{t("toc.loading")}</div> : error ? (
          <div className="toc-status" role="alert"><p>{t("toc.failed")}</p><button type="button" className="reading-action" onClick={() => setRetry((value) => value + 1)}>{t("toc.retry")}</button></div>
        ) : groups.length === 0 ? <div className="toc-status">{t("toc.empty")}</div> : groups.map(({ unit, unitEn, lectures }, index) => {
          const isOpen = openUnits.has(unit);
          const listId = `${tocId}-unit-${index}`;
          return (
            <div key={unit} className="toc-volume-group">
              <button type="button" className="toc-volume-header" onClick={() => toggleUnit(unit)} aria-expanded={isOpen} aria-controls={listId}>
                <Icon name="chevron-down" size={14} className={isOpen ? "toc-chevron is-open" : "toc-chevron"} />
                <span>{name(unit, unitEn)}</span><span className="toc-volume-count">{lectures.length}</span>
              </button>
              <div id={listId} className="toc-period-list" hidden={!isOpen}>
                <div className="toc-period-group">
                  <div className="toc-article-list">
                    {lectures.map((lecture) => {
                      const isActive = lecture.id === currentLectureId;
                      const displayTitle = name(lecture.title, lecture.title_en);
                      return (
                        <button key={lecture.id} type="button" ref={isActive ? activeRef : null} className={`toc-article-btn${isActive ? " active" : ""}`} aria-current={isActive ? "page" : undefined} onClick={() => { closeMobileDirectory(); onSelect(lecture.id); }} title={`${displayTitle}${lecture.title_en ? ` · ${lecture.title_en}` : ""}`}>
                          <span className="toc-lecture-number">{String(lecture.number).padStart(2, "0")}</span>
                          {displayTitle}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
