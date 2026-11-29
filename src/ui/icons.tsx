/** Hand-drawn SVG marks for this app. No icon packs. */

export function ChipMark({ size = 28, base = '#c81f2c', insert = '#f7f1e6' }: { size?: number; base?: string; insert?: string }) {
  const notches = Array.from({ length: 6 }, (_, i) => i * 60);
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <ellipse cx="20" cy="23" rx="18" ry="15" fill="#5e0b12" />
      <ellipse cx="20" cy="19" rx="18" ry="15" fill={base} />
      {notches.map((a) => (
        <rect key={a} x="17.5" y="4" width="5" height="4.5" rx="1.2" fill={insert} transform={`rotate(${a} 20 19) scale(1 1)`} style={{ transformOrigin: '20px 19px', transform: `rotate(${a}deg) scaleY(0.83)` }} />
      ))}
      <ellipse cx="20" cy="19" rx="9.5" ry="8" fill={insert} />
      <rect x="16.5" y="15.8" width="7" height="6.4" rx="1.6" fill={base} transform="rotate(-18 20 19)" />
      <ellipse cx="13" cy="11" rx="5" ry="2" fill="#fff" opacity="0.35" transform="rotate(-25 13 11)" />
    </svg>
  );
}

export function KnobMark({ size = 26 }: { size?: number }) {
  const ridges = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      {ridges.map((a) => (
        <rect key={a} x="18.6" y="2" width="2.8" height="7" rx="1.2" fill="currentColor" opacity="0.85" transform={`rotate(${a} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="13" fill="currentColor" />
      <circle cx="20" cy="20" r="10" fill="none" stroke="var(--enamel)" strokeOpacity="0.25" strokeWidth="1.5" />
      <rect x="18.5" y="9" width="3" height="9" rx="1.5" fill="var(--enamel)" />
    </svg>
  );
}

export function MicMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 18v3.5M8.5 21.5h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CloseMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function AvatarMark({ size = 28, color = '#ff4f6d' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <path d="M20 3c9 0 16 6 16 15 0 10-7 19-16 19S4 28 4 18C4 9 11 3 20 3z" fill={color} stroke="#1b0b33" strokeWidth="3.5" />
      <circle cx="14.5" cy="18" r="2.6" fill="#1b0b33" />
      <circle cx="25.5" cy="18" r="2.6" fill="#1b0b33" />
      <path d="M14 25c3.5 3 8.5 3 12 0" fill="none" stroke="#1b0b33" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
