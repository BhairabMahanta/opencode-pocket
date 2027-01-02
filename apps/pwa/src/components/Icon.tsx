import type { CSSProperties, ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  inbox: (
    <>
      <path d="M4 13l2.6-7.4A2 2 0 0 1 8.5 4.3h7a2 2 0 0 1 1.9 1.3L20 13v4.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z" />
      <path d="M4 13.5h4l1.4 2.3h5.2l1.4-2.3h4" />
    </>
  ),
  folder: (
    <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l1.8 1.8h7.2a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  ),
  sliders: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="9" cy="7" r="2.2" fill="var(--bg, #0b0f14)" />
      <circle cx="15" cy="12" r="2.2" fill="var(--bg, #0b0f14)" />
      <circle cx="7.5" cy="17" r="2.2" fill="var(--bg, #0b0f14)" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.6" />
      <circle cx="8.4" cy="9.4" r="1.5" fill="currentColor" stroke="none" />
      <path d="M4.5 16.6l4.5-4.1a1.4 1.4 0 0 1 1.9 0l2.9 2.6 1.8-1.6a1.4 1.4 0 0 1 1.9 0l3 2.7" />
    </>
  ),
  paperclip: (
    <path d="M20.5 11.3l-8.2 8.2a5.2 5.2 0 0 1-7.4-7.4l8.4-8.4a3.5 3.5 0 0 1 5 5l-8.4 8.4a1.8 1.8 0 0 1-2.6-2.6l7.7-7.7" />
  ),
  share: (
    <>
      <path d="M12 3.5v11.5" />
      <path d="M8 7.2L12 3.5l4 3.7" />
      <path d="M5 12.5v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3.5v11" />
      <path d="M7.5 10.5L12 15l4.5-4.5" />
      <path d="M5 20.5h14" />
    </>
  ),
  back: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  chevronRight: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  chevronDown: <path d="M5.5 9.5L12 16l6.5-6.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  refresh: (
    <>
      <path d="M20 12a8 8 0 0 1-14.3 4.9" />
      <path d="M4 12a8 8 0 0 1 14.3-4.9" />
      <path d="M18.5 3.5v4h-4" />
      <path d="M5.5 20.5v-4h4" />
    </>
  ),
  qr: (
    <>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" />
      <path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM20 14v1.5M14 20h1.5" />
    </>
  ),
  bell: (
    <>
      <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4.2 1.6 5.4 1.8 5.6H4.7c.2-.2 1.8-1.4 1.8-5.6z" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  audio: (
    <>
      <path d="M9.5 17.5V6l10-2v11.5" />
      <circle cx="7" cy="17.5" r="2.5" />
      <circle cx="17" cy="15.5" r="2.5" />
    </>
  ),
  bellOff: (
    <>
      <path d="M8.5 5.3A5.5 5.5 0 0 1 17.5 10c0 1.8.3 3.1.7 4" />
      <path d="M6.6 8.2c-.1.6-.1 1.2-.1 1.8 0 4.2-1.6 5.4-1.8 5.6h10.8" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
      <path d="M4 4l16 16" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4.5" width="16" height="6.5" rx="2" />
      <rect x="4" y="13" width="16" height="6.5" rx="2" />
      <path d="M7.5 7.7h.01M7.5 16.2h.01" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  more: (
    <>
      <circle cx="12" cy="5.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18.5" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.3c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3V7" />
      <path d="M6.5 7l.8 11.2c.1 1 .9 1.8 2 1.8h5.4c1.1 0 1.9-.8 2-1.8L17.5 7" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  fork: (
    <>
      <circle cx="6" cy="5" r="2.1" />
      <circle cx="18" cy="5" r="2.1" />
      <circle cx="12" cy="19" r="2.1" />
      <path d="M6 7.1v3.4a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.1" />
      <path d="M12 13.5v3.4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <path d="M12 7.8h.01" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z" />,
  monitor: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11.5" rx="2" />
      <path d="M8.5 20h7M12 16v4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.8 5.9A9.4 9.4 0 0 1 12 5.8c6 0 9.2 6.2 9.2 6.2a16 16 0 0 1-3 3.8" />
      <path d="M6.2 7.5A16 16 0 0 0 2.8 12S6 18.2 12 18.2c1.2 0 2.3-.2 3.3-.6" />
      <path d="M10 10a2.8 2.8 0 0 0 4 4" />
    </>
  ),
  external: (
    <>
      <path d="M13.5 4.5H19.5V10.5" />
      <path d="M19.5 4.5L11 13" />
      <path d="M10 5.5H6.5A2 2 0 0 0 4.5 7.5v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V14" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4.5 12h15" />
      <path d="M13.5 6l6 6-6 6" />
    </>
  ),
  chat: (
    <>
      <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-5.2l-4.3 3.4v-3.4H7a2.5 2.5 0 0 1-2.5-2.5z" />
      <path d="M8.5 8.8h7M8.5 12h4.5" />
    </>
  ),
  square: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.2 12.3l2.6 2.6 5-5.2" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z" />
    </>
  ),
  wifi: (
    <>
      <path d="M4 9.5a12 12 0 0 1 16 0" />
      <path d="M7.2 12.8a7.5 7.5 0 0 1 9.6 0" />
      <path d="M10.2 16a3.2 3.2 0 0 1 3.6 0" />
      <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  logOut: (
    <>
      <path d="M9.5 4.5h-3A2 2 0 0 0 4.5 6.5v11a2 2 0 0 0 2 2h3" />
      <path d="M14.5 8l4 4-4 4" />
      <path d="M18.5 12H9" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5l7.5 2.8v5.4c0 4.4-3 7.6-7.5 8.8-4.5-1.2-7.5-4.4-7.5-8.8V6.3z" />
      <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 22,
  strokeWidth = 1.9,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="1.5" y="1.5" width="61" height="61" rx="16" fill="#2B4BFF" />
      <rect x="20" y="10" width="24" height="31" rx="4.5" fill="#F4F7FF" />
      <text
        x="32"
        y="34"
        textAnchor="middle"
        fontFamily="'Archivo Variable', Archivo, Arial, sans-serif"
        fontWeight="900"
        fontSize="23"
        fill="#081026"
      >
        P
      </text>
      <rect x="10.5" y="29" width="43" height="25.5" rx="4.5" fill="#FFB72B" stroke="#081026" strokeWidth="2.8" />
      <path d="M13.2 33.2L32 47.2l18.8-14" stroke="#081026" strokeWidth="2.6" strokeLinejoin="round" fill="none" />
      <circle cx="32" cy="47" r="3" fill="#2B4BFF" stroke="#081026" strokeWidth="1.8" />
    </svg>
  );
}
