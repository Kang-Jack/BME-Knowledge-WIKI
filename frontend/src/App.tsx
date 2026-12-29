import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import Icon, { type IconName } from "./components/Icon";
import PageErrorBoundary from "./components/PageErrorBoundary";
import HomePage from "./pages/HomePage";
import { useLang } from "./i18n";

const GraphPage = lazy(() => import("./pages/GraphPage"));
const LecturePage = lazy(() => import("./pages/LecturePage"));
const PodcastPage = lazy(() => import("./pages/PodcastPage"));
const ReferencesPage = lazy(() => import("./pages/ReferencesPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));

function WorkspaceRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  return <PageErrorBoundary resetKey={location.pathname}><Suspense fallback={<div className="state-panel route-loading" role="status"><span className="loading-dot" />正在打开档案…</div>}>{children}</Suspense></PageErrorBoundary>;
}

const navItems: { to: string; labelKey: string; icon: IconName; groupKey?: string }[] = [
  { to: "/", labelKey: "nav.home", icon: "compass", groupKey: "nav.group.read" },
  { to: "/lectures", labelKey: "nav.lectures", icon: "book" },
  { to: "/podcasts", labelKey: "nav.podcasts", icon: "audio" },
  { to: "/graph", labelKey: "nav.graph", icon: "graph", groupKey: "nav.group.explore" },
  { to: "/search", labelKey: "nav.search", icon: "search" },
  { to: "/references", labelKey: "nav.references", icon: "compass", groupKey: "nav.group.about" },
];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, setLang, t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const activePage = navItems.find((item) => item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to));
  const pageName = activePage ? t(activePage.labelKey) : t("shell.workbench");

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = `${pageName}${t("shell.titleSuffix")}`;
  }, [location.pathname, pageName, t]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMenuOpen(false);
        const searchInput = document.getElementById("archive-query");
        if (searchInput) searchInput.focus();
        else navigate("/search");
      }
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, menuOpen]);

  useEffect(() => {
    const update = () => setShowBackTop(window.scrollY > 600);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">{t("shell.skip")}</a>
      <aside className={`side-nav${menuOpen ? " mobile-open" : ""}`}>
        <div className="brand-row">
          <Link className="brand-block" to="/" aria-label="BME 知识库首页" onClick={() => setMenuOpen(false)}>
            <div className="brand-mark">生</div>
            <div><div className="brand">BME 知识库</div><div className="brand-subtitle">BIOMEDICAL ENGINEERING ARCHIVE</div></div>
          </Link>
          <button ref={menuButton} className="mobile-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="primary-navigation" aria-label={menuOpen ? "关闭导航" : "打开导航"} onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? "close" : "menu"} /></button>
        </div>
        <nav id="primary-navigation" className="nav-list" aria-label="主导航">
          {navItems.map((item) => <div key={item.to}>
            {item.groupKey && <div className="nav-group-label">{t(item.groupKey)}</div>}
            <NavLink to={item.to} end={item.to === "/"} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? "active" : undefined}>
              <Icon name={item.icon} size={18} /><span>{t(item.labelKey)}</span><span className="nav-active-dot" />
            </NavLink>
          </div>)}
        </nav>
        <div className="side-footer">
          <div className="side-archive-note"><span className="archive-line" /><span dangerouslySetInnerHTML={{ __html: t("shell.footerLine") }} /></div>
          <div className="archive-edition">{t("shell.edition")}</div>
        </div>
      </aside>
      <div className="workspace">
        <header className="workspace-topbar">
          <div className="topbar-breadcrumb"><span>{t("shell.crumb")}</span><span aria-hidden="true">/</span><strong>{pageName}</strong></div>
          <div className="topbar-actions">
            <button type="button" className="lang-toggle" onClick={() => setLang(lang === "zh" ? "en" : "zh")} aria-label={lang === "zh" ? "Switch to English" : "切换为中文"}>
              <span className={lang === "zh" ? "on" : ""}>中</span><span aria-hidden="true">/</span><span className={lang === "en" ? "on" : ""}>EN</span>
            </button>
            <Link className="topbar-search" to="/search" aria-label="全局搜索（⌘ 或 Ctrl K）"><Icon name="search" size={16} /><span>{t("shell.topsearch")}</span><kbd>⌘ / Ctrl K</kbd></Link>
          </div>
        </header>
        <main id="main-content" className="main-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/graph" element={<WorkspaceRoute><GraphPage /></WorkspaceRoute>} />
            <Route path="/lectures" element={<WorkspaceRoute><LecturePage /></WorkspaceRoute>} />
            <Route path="/lectures/:id" element={<WorkspaceRoute><LecturePage /></WorkspaceRoute>} />
            <Route path="/podcasts" element={<WorkspaceRoute><PodcastPage /></WorkspaceRoute>} />
            <Route path="/search" element={<WorkspaceRoute><SearchPage /></WorkspaceRoute>} />
            <Route path="/references" element={<WorkspaceRoute><ReferencesPage /></WorkspaceRoute>} />
            <Route path="*" element={<div className="page-inner"><div className="state-panel"><h1>{t("shell.notFound.title")}</h1><p className="muted">{t("shell.notFound.desc")}</p><Link className="button-primary" to="/">{t("shell.notFound.back")} <Icon name="arrow-right" size={16} /></Link></div></div>} />
          </Routes>
        </main>
      </div>
      {showBackTop && <button type="button" className="back-to-top is-visible" aria-label="回到顶部" onClick={() => { window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); document.getElementById("main-content")?.focus({ preventScroll: true }); }}><Icon name="arrow-up" size={18} /></button>}
    </div>
  );
}
