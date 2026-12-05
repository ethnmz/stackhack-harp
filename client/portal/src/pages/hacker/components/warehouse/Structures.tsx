import { C, type IlloProps } from "./palette";

function HookTop({ cx, len }: { cx: number; len: number }) {
  return (
    <g>
      <line x1={cx} y1={0} x2={cx} y2={len} stroke={C.ink} strokeWidth={2.2} />
      <rect x={cx - 10} y={len} width={20} height={14} rx={3} fill={C.gold} />
      <rect x={cx - 10} y={len + 10} width={20} height={4} fill={C.goldDark} />
      <path d={`M${cx} ${len + 14}v6a6 6 0 1 1 -6 6`} fill="none" stroke={C.steelDark} strokeWidth={3.4} strokeLinecap="round" />
    </g>
  );
}

export function HangingBeam({ className = "", style, cable = 120 }: IlloProps & { cable?: number }) {
  const hy = cable + 32;
  return (
    <svg viewBox={`0 0 260 ${hy + 64}`} className={`overflow-visible ${className}`} style={style} aria-hidden>
      <g className="sway illo" style={{ transformOrigin: "130px 0px" }}>
        <HookTop cx={130} len={cable} />
        <line x1={130} y1={hy} x2={34} y2={hy + 30} stroke={C.ink} strokeWidth={2} />
        <line x1={130} y1={hy} x2={226} y2={hy + 30} stroke={C.ink} strokeWidth={2} />
        <rect x={14} y={hy + 28} width={232} height={8} rx={2} fill={C.maroon} />
        <rect x={20} y={hy + 36} width={220} height={18} fill={C.maroonLight} />
        <rect x={14} y={hy + 54} width={232} height={8} rx={2} fill={C.maroon} />
        {[46, 96, 164, 214].map((x) => (
          <circle key={x} cx={x} cy={hy + 45} r={3.5} fill={C.maroonDark} />
        ))}
      </g>
    </svg>
  );
}

