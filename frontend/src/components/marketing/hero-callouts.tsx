/** Architect-style material callouts drawn over the "after" illustration (viewBox 960 × 640). */

const CALLOUTS = [
  { label: "Terracotta emulsion", swatch: "#BC6A45", dot: [262, 162], tag: [262, 50] },
  { label: "Wood-look HPL panels", swatch: "#9C6B47", dot: [550, 236], tag: [550, 40] },
  { label: "Slate ledgestone", swatch: "#5E6569", dot: [392, 530], tag: [392, 596] },
  { label: "Toughened glass railing", swatch: "#A9C3C1", dot: [662, 306], tag: [672, 596] },
] as const;

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export function HeroCallouts() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block">
      <svg viewBox="0 0 960 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {CALLOUTS.map(({ label, dot: [dx, dy], tag: [tx, ty] }) => (
          <g key={label}>
            <path
              d={`M${dx} ${dy}V${ty}H${tx}`}
              stroke="#1A1A17"
              strokeOpacity="0.35"
              strokeWidth="3"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={`M${dx} ${dy}V${ty}H${tx}`}
              stroke="#FFFFFF"
              strokeWidth="1"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={dx} cy={dy} r="9" fill="#FFFFFF" opacity="0.35" />
            <circle cx={dx} cy={dy} r="4.5" fill="#FFFFFF" stroke="#1A1A17" strokeOpacity="0.45" />
          </g>
        ))}
      </svg>
      {CALLOUTS.map(({ label, swatch, tag: [tx, ty] }) => (
        <span
          key={label}
          className="absolute inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border border-white/60 bg-white/90 py-1 pr-2.5 pl-1.5 text-[11px] font-medium whitespace-nowrap text-foreground shadow-soft backdrop-blur"
          style={{ left: pct(tx, 960), top: pct(ty, 640) }}
        >
          <span className="size-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: swatch }} />
          {label}
        </span>
      ))}
    </div>
  );
}
