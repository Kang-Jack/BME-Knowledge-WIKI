import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { getStoredLang, tStatic } from "../i18n";
import "../styles/page-error.css";

type Props = {
  children: ReactNode;
  resetKey: string;
};

type State = { failed: boolean };

export default class PageErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (previous.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;

    const lang = getStoredLang();
    const recovery = (
      <section className="page-load-error" role="alert" aria-labelledby="page-load-error-title">
        <span className="page-load-error-mark" aria-hidden="true">{lang === "en" ? "B" : "阅"}</span>
        <div className="eyebrow">{tStatic("err.eyebrow", lang)}</div>
        <h1 id="page-load-error-title">{tStatic("err.title", lang)}</h1>
        <p>{tStatic("err.desc", lang)}</p>
        <div className="page-load-error-actions">
          {/* React.lazy caches rejected imports; a full reload can fetch the current page bundle. */}
          <button type="button" onClick={() => window.location.reload()}>{tStatic("err.reload", lang)}</button>
          <Link to="/">{tStatic("err.back", lang)}</Link>
        </div>
      </section>
    );

    return recovery;
  }
}
