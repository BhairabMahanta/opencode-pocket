export function EmptyEnvelope() {
  return (
    <svg className="empty-art" viewBox="0 0 220 160" fill="none" aria-hidden="true">
      <path d="M16 46c20-24 48-30 82-22" stroke="var(--air)" strokeWidth="1.7" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="16" cy="46" r="3.4" fill="var(--signal)" />
      <g transform="rotate(-4 110 82)">
        <rect x="74" y="22" width="72" height="92" rx="7" fill="var(--sheet)" stroke="var(--paper)" strokeWidth="2" />
        <text
          x="110"
          y="88"
          textAnchor="middle"
          fontFamily="'Archivo Variable', Archivo, 'Helvetica Neue', Arial, sans-serif"
          fontWeight="900"
          fontSize="56"
          fill="var(--signal)"
        >
          P
        </text>
        <path d="M89 98h42" stroke="var(--paper)" strokeOpacity="0.32" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path
        d="M48 94l62 40 62-40v34a10 10 0 0 1-10 10H58a10 10 0 0 1-10-10V94z"
        fill="var(--sheet-2)"
        stroke="var(--paper)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M48 94l62 40 62-40" stroke="var(--signal)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M49 137l43-29M171 137l-43-29" stroke="var(--paper)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <g transform="rotate(8 180 48)">
        <rect x="163" y="28" width="36" height="40" rx="4" fill="var(--signal)" />
        <rect
          x="168.5"
          y="33.5"
          width="25"
          height="29"
          rx="2"
          stroke="var(--signal-ink)"
          strokeWidth="1.5"
          strokeDasharray="2 3"
        />
        <circle cx="181" cy="48" r="6.5" fill="var(--signal-ink)" />
      </g>
    </svg>
  );
}
