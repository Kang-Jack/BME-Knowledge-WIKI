import type { CSSProperties } from "react";

const paths = {
  search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m16 16 4.2 4.2" /></>,
  "arrow-right": <><path d="M4 12h16m-6-6 6 6-6 6" /></>,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  book: <><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" /></>,
  timeline: <><path d="M5 4v16m0-13h13M5 17h13" /><circle cx="5" cy="7" r="2" /><circle cx="5" cy="17" r="2" /><path d="M11 12h8" /></>,
  graph: <><circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="18" r="2.5" /><circle cx="19" cy="18" r="2.5" /><path d="m10.8 7.3-4.6 8.4m7-8.4 4.6 8.4M7.5 18h9" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  screen: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  "arrow-up": <path d="M12 20V4m-6 6 6-6 6 6" />,
  check: <path d="m5 12 4 4L19 6" />,
  audio: <path d="M4 10v4m4-7v10m4-13v16m4-12v8m4-5v2" />,
  play: <path d="M8 5.5v13l11-6.5-11-6.5Z" />,
  pause: <path d="M9.5 5v14m5-14v14" />,
  cap: <><path d="m12 4 9 4.5-9 4.5-9-4.5L12 4Z" /><path d="M6.5 10.5V15c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5M21 8.5V14" /></>,
  edit: <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Zm11.5-13 1.5-1.5m-2 8h6" />,
};
export type IconName = keyof typeof paths;

export default function Icon({ name, size = 20, className, style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className} style={style}>{paths[name]}</svg>;
}
