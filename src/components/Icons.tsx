type IconProps = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
});

export function LibraryMark({ size = 26, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden focusable="false">
      <path d="M12 3 3 7.4h18L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M3.6 17h16.8M2.6 20h18.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon({ size = 17, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function StarIcon({ size = 17, filled = false, className }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} className={className}>
      <path d="m12 3.6 2.6 5.3 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.6Z" />
    </svg>
  );
}

export function RefreshIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

export function PinIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

export function PhoneIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.7 2 2 0 0 1 6 3.5Z" />
    </svg>
  );
}

export function MailIcon({ size = 13, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </svg>
  );
}

export function ArrowIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 12h13M13 6.5 18.5 12 13 17.5" />
    </svg>
  );
}

export function CloseIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ChevronIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m6 15 6-6 6 6" />
    </svg>
  );
}

export function SeatIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M7 4v9h10V4" />
      <path d="M5 13h14v5H5z" />
      <path d="M7 18v2M17 18v2" />
    </svg>
  );
}

export function MonitorIcon({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="4.5" width="18" height="12" rx="1.8" />
      <path d="M9 20h6M12 16.5V20" />
    </svg>
  );
}

export function BookmarkIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6.5 3.5h11v17l-5.5-4-5.5 4v-17Z" />
    </svg>
  );
}

export function CompassIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15 9-1.8 4.2L9 15l1.8-4.2L15 9Z" />
    </svg>
  );
}

export function ClockIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function HelpIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.8" />
      <path d="M12 16.6h.01" />
    </svg>
  );
}

export function GridIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
    </svg>
  );
}

export function SoundIcon({ size = 14, on = true, className }: IconProps & { on?: boolean }) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 9.5h3l4-3.5v12l-4-3.5H4z" />
      {on ? <path d="M15 9a4.5 4.5 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" /> : <path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />}
    </svg>
  );
}

/** Engraved library façade used as the card artwork (no external images). */
export function Facade({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Library façade engraving">
      <g stroke="currentColor" fill="none" strokeWidth="1.4" opacity="0.9">
        <path d="M22 162h156" />
        <path d="M28 162v-6h144v6" />
        <path d="M34 150h132v6H34z" />
        <path d="M100 32 44 58h112L100 32Z" />
        <path d="M52 66h96" />
        <path d="M58 74v70M78 74v70M98 74v70M118 74v70M138 74v70" />
        <path d="M50 144h100" />
        <path d="M52 62v4M148 62v4" />
      </g>
      <g stroke="currentColor" fill="none" strokeWidth="0.8" opacity="0.45">
        {Array.from({ length: 7 }).map((_, row) =>
          Array.from({ length: 3 }).map((__, col) => (
            <rect key={`${row}-${col}`} x={62 + col * 20} y={80 + row * 9} width="12" height="5" />
          )),
        )}
        <path d="M36 168h128M40 173h120M46 178h108" />
        <path d="M100 40v18" />
      </g>
      <g stroke="currentColor" strokeWidth="1" opacity="0.55" fill="none">
        <circle cx="100" cy="52" r="4" />
        <path d="M34 60h132" />
      </g>
    </svg>
  );
}
