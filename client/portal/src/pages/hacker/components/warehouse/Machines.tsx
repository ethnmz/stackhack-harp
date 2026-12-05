import { C, type IlloProps } from "./palette";

function bar(x1: number, y1: number, x2: number, y2: number, w: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w / 2);
  const ny = (dx / len) * (w / 2);
  return `M${x1 + nx} ${y1 + ny}L${x2 + nx} ${y2 + ny}L${x2 - nx} ${y2 - ny}L${x1 - nx} ${y1 - ny}Z`;
}

const Wheel = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={C.tire} />
    <circle cx={cx} cy={cy} r={r * 0.48} fill={C.steelLight} />
    <circle cx={cx} cy={cy} r={r * 0.18} fill={C.steelDark} />
  </g>
);

export function Forklift({ className = "", style }: IlloProps) {
  return (
    <svg viewBox="0 0 220 180" className={`illo overflow-visible ${className}`} style={style} aria-hidden>
      <rect x="2" y="112" width="78" height="10" rx="2" fill={C.woodMid} />
      <rect x="8" y="122" width="10" height="6" fill={C.woodDark} />
      <rect x="36" y="122" width="10" height="6" fill={C.woodDark} />
      <rect x="64" y="122" width="10" height="6" fill={C.woodDark} />
      <rect x="8" y="58" width="66" height="54" rx="3" fill={C.wood} />
      <rect x="8" y="58" width="66" height="9" fill={C.woodMid} />
      <rect x="8" y="103" width="66" height="9" fill={C.woodMid} />
      <path d={bar(14, 66, 68, 104, 7)} fill={C.woodMid} />
      <rect x="8" y="58" width="66" height="54" rx="3" fill="none" stroke={C.woodDark} strokeWidth="2.5" />
      <rect x="0" y="128" width="96" height="6" rx="2" fill={C.steelDark} />
      <rect x="84" y="18" width="8" height="150" rx="2" fill={C.steel} />
      <rect x="96" y="18" width="8" height="150" rx="2" fill={C.steelDark} />
      <rect x="82" y="96" width="24" height="40" rx="2" fill={C.steelDark} />
      <path d="M104 104h86a16 16 0 0 1 16 16v38h-102Z" fill={C.gold} />
      <path d="M176 92h22a14 14 0 0 1 14 14v52h-36Z" fill={C.goldDark} />
      <rect x="104" y="140" width="108" height="10" fill={C.goldDark} />
      <path d={bar(112, 104, 112, 34, 6)} fill={C.steelDark} />
      <path d={bar(168, 104, 160, 34, 6)} fill={C.steelDark} />
      <rect x="106" y="28" width="62" height="8" rx="3" fill={C.steelDark} />
      <path d="M146 76h18a4 4 0 0 1 4 4v24h-26V80a4 4 0 0 1 4-4Z" fill={C.maroon} />
      <path d={bar(128, 98, 138, 78, 4)} fill={C.ink} />
      <rect x="132" y="74" width="16" height="5" rx="2.5" fill={C.ink} transform="rotate(-20 140 76)" />
      <Wheel cx={128} cy={158} r={20} />
      <Wheel cx={192} cy={160} r={17} />
    </svg>
  );
}
