import { C, type IlloProps } from "./palette";

const RACK_UPRIGHT = "#4F6A86";
const RACK_UPRIGHT_DARK = "#3D556E";
const RACK_BEAM = C.orange;
const CARD = "#D8B27A";
const CARD_DARK = "#C39A5F";

function Carton({ x, y, w, h, tape = false }: { x: number; y: number; w: number; h: number; tape?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill={CARD} />
      <rect x={x} y={y + h - 6} width={w} height={6} fill={CARD_DARK} />
      <rect x={x + w / 2 - 5} y={y} width={10} height={h} fill={tape ? C.gold : "#E8C895"} opacity={0.9} />
      <rect x={x + 6} y={y + 7} width={Math.min(18, w / 3)} height={8} rx={1} fill={C.white} opacity={0.75} />
    </g>
  );
}

function Crate({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill={C.wood} />
      <rect x={x} y={y} width={w} height={h} rx={2} fill="none" stroke={C.woodMid} strokeWidth={4} />
      <path d={`M${x + 4} ${y + h - 4}L${x + w - 4} ${y + 4}`} stroke={C.woodMid} strokeWidth={5} />
    </g>
  );
}

export function Racking({ className = "", style, flip = false }: IlloProps & { flip?: boolean }) {
  const W = 260;
  const H = 420;
  const levels = [118, 236, 354];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`illo overflow-visible ${className}`} style={{ ...style, transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <Carton x={14} y={62} w={52} h={56} tape />
      <Carton x={70} y={78} w={46} h={40} />
      <Crate x={136} y={66} w={104} h={52} />
      <Carton x={14} y={186} w={100} h={50} />
      <Carton x={136} y={168} w={48} h={68} tape />
      <Carton x={188} y={196} w={52} h={40} />
      <Crate x={14} y={290} w={96} h={64} />
      <Carton x={136} y={300} w={56} h={54} />
      <Carton x={196} y={318} w={44} h={36} tape />
      {levels.map((y) => (
        <g key={`p${y}`}>
          <rect x={10} y={y - 4} width={110} height={5} fill={C.woodMid} />
          <rect x={132} y={y - 4} width={112} height={5} fill={C.woodMid} />
        </g>
      ))}
      {levels.map((y) => (
        <g key={y}>
          <rect x={0} y={y} width={W} height={12} rx={2} fill={RACK_BEAM} />
          <rect x={0} y={y + 8} width={W} height={4} fill="#C9521C" />
        </g>
      ))}
      {[0, 124, W - 12].map((x) => (
        <g key={x}>
          <rect x={x} y={0} width={12} height={H} rx={2} fill={RACK_UPRIGHT} />
          <rect x={x} y={0} width={4} height={H} fill={RACK_UPRIGHT_DARK} />
          {Array.from({ length: 26 }).map((_, n) => (
            <rect key={n} x={x + 6} y={10 + n * 16} width={3} height={6} rx={1} fill={RACK_UPRIGHT_DARK} />
          ))}
          <rect x={x - 4} y={H - 8} width={20} height={8} rx={2} fill={C.steelDark} />
        </g>
      ))}
    </svg>
  );
}

export function Truss({ className = "", style }: IlloProps) {
  const W = 1440;
  const step = 60;
  return (
    <svg viewBox={`0 0 ${W} 70`} preserveAspectRatio="none" className={className} style={style} aria-hidden>
      <rect x="0" y="0" width={W} height="10" fill="#7E8892" />
      <rect x="0" y="58" width={W} height="10" fill="#7E8892" />
      <polyline
        points={Array.from({ length: W / step + 1 })
          .map((_, n) => `${n * step},${n % 2 ? 60 : 8}`)
          .join(" ")}
        fill="none"
        stroke="#8E98A2"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {Array.from({ length: W / (step * 2) + 1 }).map((_, n) => (
        <rect key={n} x={n * step * 2 - 3} y="8" width="6" height="52" fill="#8E98A2" />
      ))}
    </svg>
  );
}

export function PendantLamp({ className = "", style, cord = 70 }: IlloProps & { cord?: number }) {
  const y = cord;
  return (
    <svg viewBox={`0 0 200 ${y + 260}`} className={`overflow-visible ${className}`} style={style} aria-hidden>
      <defs>
        <linearGradient id="lamp-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4D2" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF4D2" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`M80 ${y + 34}L100 ${y + 34}L120 ${y + 34}L190 ${y + 260}H10Z`} fill="url(#lamp-cone)" />
      <line x1="100" y1="0" x2="100" y2={y} stroke={C.ink} strokeWidth="3" />
      <rect x="94" y={y - 4} width="12" height="10" rx="2" fill={C.steelDark} />
      <path d={`M70 ${y + 34}C70 ${y + 14} 84 ${y + 4} 100 ${y + 4}S130 ${y + 14} 130 ${y + 34}Z`} fill={C.teal} />
      <path d={`M70 ${y + 34}C70 ${y + 14} 84 ${y + 4} 100 ${y + 4}V${y + 34}Z`} fill={C.tealDark} opacity="0.5" />
      <ellipse cx="100" cy={y + 34} rx="16" ry="6" fill="#FFF4D2" />
    </svg>
  );
}
