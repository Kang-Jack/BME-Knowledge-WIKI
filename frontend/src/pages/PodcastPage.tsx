import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { api, mediaUrl } from "../api/client";
import Icon from "../components/Icon";
import { useLang } from "../i18n";
import type { PodcastEpisode } from "../types";
import "../styles/podcast.css";

export default function PodcastPage() {
  const { t, name } = useLang();
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let active = true;
    api.podcasts()
      .then((data) => {
        if (!active) return;
        setEpisodes(data);
        if (data.length > 0) setCurrentId(data[0].id);
      })
      .catch(() => { if (active) setError("播客列表暂时无法加载，请稍后重试。"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const current = episodes.find((item) => item.id === currentId) ?? null;

  // Switch source and keep playing when another episode is picked.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    const wasPlaying = !audio.paused;
    if (audio.dataset.episodeId !== String(current.id)) {
      audio.src = mediaUrl(current.url);
      audio.dataset.episodeId = String(current.id);
      audio.load();
      if (wasPlaying) void audio.play().catch(() => { /* autoplay may be blocked */ });
    }
  }, [current]);

  function handleSelect(episode: PodcastEpisode) {
    const audio = audioRef.current;
    if (!audio) return;
    if (episode.id === currentId) {
      if (audio.paused) void audio.play().catch(() => { /* ignore */ });
      else audio.pause();
      return;
    }
    setCurrentId(episode.id);
    // New source loading happens in the effect; resume playback after user click.
    const onLoaded = () => { void audio.play().catch(() => { /* ignore */ }); };
    audio.addEventListener("loadedmetadata", onLoaded, { once: true });
  }

  const lectureCount = new Set(episodes.flatMap((item) => item.lectures.map((l) => l.id))).size;

  return (
    <div className="page-inner podcast-page">
      <header className="podcast-heading">
        <div>
          <div className="eyebrow">{t("pp.eyebrow")}</div>
          <h1><Icon name="audio" size={26} />{t("pp.title")}</h1>
          <p>{t("pp.intro")}</p>
          <div className="podcast-heading-stats">
            <span><strong>{loading || error ? "—" : episodes.length}</strong>{t("pp.statEpisodes")}</span>
            <span><strong>{loading || error ? "—" : lectureCount}</strong>{t("pp.statLectures")}</span>
            <span>{t("pp.statFormat")}</span>
          </div>
        </div>
      </header>

      {loading && (
        <div className="reading-state" role="status">
          <span className="reading-state-mark"><Icon name="audio" size={28} /></span>
          <h2>{t("pp.loading")}</h2>
          <p>{t("pp.loadingHint")}</p>
        </div>
      )}
      {!loading && error && (
        <div className="reading-state reading-state--error" role="alert">
          <h2>{t("pp.failed")}</h2>
          <p>{error}</p>
        </div>
      )}
      {!loading && !error && current && (
        <>
          <section className="panel podcast-player" aria-label={t("pp.player")}>
            <div className="podcast-player-head">
              <span className={`podcast-player-badge${isPlaying ? " is-playing" : ""}`} aria-hidden="true">
                <i /><i /><i />
              </span>
              <div>
                <div className="eyebrow">{t("pp.nowPlaying")}EP{current.episode}{current.part}</div>
                <h2>{current.title}</h2>
              </div>
              <div className="podcast-player-lectures">
                {current.lectures.map((lecture) => (
                  <Link key={lecture.id} className="podcast-lecture-chip" to={`/lectures/${lecture.id}`} title={lecture.unit ?? ""}>
                    {t("pp.lectureChip", { n: lecture.number })}
                  </Link>
                ))}
              </div>
            </div>
            <audio
              ref={audioRef}
              controls
              preload="metadata"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
          </section>

          <section aria-label={t("pp.playlist")}>
            <div className="podcast-list-heading"><span className="eyebrow">{t("pp.playlist")}</span><span>{t("pp.playlistHint", { n: episodes.length })}</span></div>
            <ol className="panel podcast-list">
              {episodes.map((episode) => {
                const isCurrent = episode.id === currentId;
                return (
                  <li key={episode.id} className={`podcast-row${isCurrent ? " is-current" : ""}`}>
                    <button type="button" className="podcast-row-main" onClick={() => handleSelect(episode)} aria-label={`${isCurrent && isPlaying ? t("pp.pause") : t("pp.play")}：EP${episode.episode}${episode.part} ${episode.title}`}>
                      <span className="podcast-row-play" aria-hidden="true"><Icon name={isCurrent && isPlaying ? "pause" : "play"} size={15} /></span>
                      <span className="podcast-row-episode">EP{episode.episode}{episode.part}</span>
                      <span className="podcast-row-title">{episode.title}</span>
                    </button>
                    <span className="podcast-row-lectures">
                      {episode.lectures.map((lecture) => (
                        <Link key={lecture.id} className="podcast-lecture-chip" to={`/lectures/${lecture.id}`} title={name(lecture.unit ?? "", lecture.unit_en)}>
                          {t("pp.lectureChip", { n: lecture.number })} · {name(lecture.title, lecture.title_en)}
                        </Link>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
