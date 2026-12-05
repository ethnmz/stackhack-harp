import { useId } from "react";
import { C, type IlloProps } from "./palette";

const svgCls = (c: string) => `illo overflow-visible ${c}`;

export function Cone({ className = "", style }: IlloProps) {
  return (
    <svg viewBox="0 0 70 84" className={svgCls(className)} style={style} aria-hidden>
      <rect x="2" y="72" width="66" height="10" rx="4" fill={C.ink} />
      <path d="M29 4h12l18 70H11Z" fill={C.orange} />
      <path d="M29 4h6l-6 70H11Z" fill="#D9531A" />
      <path d="M24.5 22h21l3.4 13H21.1Z" fill={C.white} />
      <path d="M19 44h32l3.6 14H15.4Z" fill={C.white} />
      <rect x="27" y="2" width="16" height="6" rx="3" fill={C.orange} />
    </svg>
  );
}

export function Pallet({ className = "", style, boxes = 3 }: IlloProps & { boxes?: number }) {
  return (
    <svg viewBox="0 0 200 130" className={svgCls(className)} style={style} aria-hidden>
      {boxes >= 1 && <Box x={10} y={58} w={88} h={50} />}
      {boxes >= 2 && <Box x={100} y={58} w={90} h={50} />}
      {boxes >= 3 && <Box x={40} y={6} w={100} h={52} tape />}
      <rect x="4" y="108" width="192" height="8" rx="2" fill={C.wood} />
      {[8, 90, 172].map((x) => (
        <rect key={x} x={x} y={116} width={20} height={12} fill={C.woodDark} />
      ))}
      <rect x="4" y="126" width="192" height="4" fill={C.woodMid} />
    </svg>
  );
}

function Box({ x, y, w, h, tape = false }: { x: number; y: number; w: number; h: number; tape?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="#D8B27A" />
      <rect x={x} y={y + h - 8} width={w} height={8} fill="#C39A5F" />
      <rect x={x + w / 2 - 7} y={y} width={14} height={h} fill={tape ? C.gold : "#E8C895"} opacity={0.9} />
      <rect x={x + 8} y={y + 10} width={18} height={10} rx={1} fill={C.white} opacity={0.75} />
    </g>
  );
}

export function Crate({ className = "", style, top = false }: IlloProps & { top?: boolean }) {
  const band = top ? C.gold : C.maroon;
  return (
    <svg viewBox="0 0 160 150" className={`overflow-visible ${className}`} style={style} aria-hidden>
      <ellipse cx="80" cy="146" rx="70" ry="5" fill={C.ink} opacity="0.12" />
      <g className="illo">
        <rect x="8" y="46" width="144" height="98" rx="4" fill={C.wood} />
        {[64, 84, 104, 124].map((y) => (
          <rect key={y} x="8" y={y} width="144" height="3" fill={C.woodMid} opacity="0.6" />
        ))}
        <rect x="8" y="46" width="14" height="98" fill={C.woodMid} />
        <rect x="138" y="46" width="14" height="98" fill={C.woodMid} />
        <rect x="8" y="132" width="144" height="12" fill={C.woodMid} />
        <path d={`M22 132L138 60`} stroke={C.woodMid} strokeWidth="11" />
        <rect x="66" y="46" width="28" height="98" fill={band} />
        <text
          x="80"
          y="112"
          textAnchor="middle"
          fill={top ? C.maroon : C.gold}
          style={{ fontFamily: "'Les Flos Sage', sans-serif", fontSize: 44 }}
        >
          ?
        </text>
        <g className="crate-lid">
          <rect x="2" y="30" width="156" height="20" rx="4" fill={C.woodMid} />
          <rect x="2" y="44" width="156" height="6" fill={C.woodDark} opacity="0.5" />
          <rect x="66" y="30" width="28" height="20" fill={band} />
          {[16, 144].map((cx) => (
            <circle key={cx} cx={cx} cy={40} r={3} fill={C.woodDark} />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function Barrier({ className = "", style }: IlloProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 180 120" className={svgCls(className)} style={style} aria-hidden>
      <defs>
        <pattern id={`st${id}`} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="26" height="26" fill={C.cream} />
          <rect width="13" height="26" fill={C.maroon} />
        </pattern>
      </defs>
      <path d="M30 40L10 118H22L40 40Z" fill={C.steelDark} />
      <path d="M150 40L170 118H158L140 40Z" fill={C.steelDark} />
      <path d="M36 40L52 118H40L26 40Z" fill={C.steel} />
      <path d="M144 40L128 118H140L154 40Z" fill={C.steel} />
      <rect x="4" y="30" width="172" height="26" rx="3" fill={`url(#st${id})`} />
      <rect x="4" y="66" width="172" height="20" rx="3" fill={`url(#st${id})`} />
      <rect x="4" y="30" width="172" height="26" rx="3" fill="none" stroke={C.maroonDark} strokeWidth="2" />
      <rect x="4" y="66" width="172" height="20" rx="3" fill="none" stroke={C.maroonDark} strokeWidth="2" />
      <rect x="80" y="18" width="20" height="14" rx="2" fill={C.ink} />
      <path d="M78 18a12 12 0 0 1 24 0Z" fill={C.gold} />
    </svg>
  );
}

export function Toolbox({ className = "", style }: IlloProps) {
  return (
    <svg viewBox="0 0 160 110" className={svgCls(className)} style={style} aria-hidden>
      <path d="M48 8L60 40" stroke={C.woodDark} strokeWidth="7" strokeLinecap="round" />
      <rect x="34" y="0" width="28" height="12" rx="3" fill={C.steelDark} transform="rotate(-22 48 6)" />
      <path d="M100 0L96 40" stroke={C.steel} strokeWidth="8" strokeLinecap="round" />
      <circle cx="101" cy="2" r="9" fill={C.steel} />
      <circle cx="101" cy="0" r="4" fill={C.cream} />
      <path d="M52 34V24a6 6 0 0 1 6-6h44a6 6 0 0 1 6 6v10" fill="none" stroke={C.ink} strokeWidth="6" />
      <rect x="6" y="34" width="148" height="72" rx="6" fill={C.maroon} />
      <rect x="6" y="34" width="148" height="22" rx="6" fill={C.maroonLight} />
      <rect x="6" y="54" width="148" height="4" fill={C.maroonDark} />
      <rect x="32" y="50" width="16" height="14" rx="2" fill={C.gold} />
      <rect x="112" y="50" width="16" height="14" rx="2" fill={C.gold} />
      <rect x="6" y="96" width="148" height="10" rx="4" fill={C.maroonDark} />
    </svg>
  );
}

