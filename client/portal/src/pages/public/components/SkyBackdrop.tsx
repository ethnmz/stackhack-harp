import city from "@/assets/city-skyline.svg";

const HAZE = "#a9c3d6";
const HAZE_DARK = "#97b3c8";

export function Cloud({ className = "", variant = 0 }: { className?: string; variant?: 0 | 1 }) {
  return (
    <svg viewBox="0 0 200 80" className={className} aria-hidden>
      {variant === 0 ? (
        <path d="M30 70a24 24 0 0 1 6-47 34 34 0 0 1 62-8 28 28 0 0 1 44 12 26 26 0 0 1 28 43Z" fill="#fff" opacity="0.85" />
      ) : (
        <path d="M24 70a20 20 0 0 1 14-36 28 28 0 0 1 52-6 22 22 0 0 1 36 18 18 18 0 0 1 10 24Z" fill="#fff" opacity="0.75" />
      )}
    </svg>
  );
}

// Distant tower crane: lattice mast and jib, cab, counterweights, trolley,
// hook block and pendant lines, all in the city's haze blues.
export function TowerCrane({ className = "", flip = false, load = true }: { className?: string; flip?: boolean; load?: boolean }) {
  const mastX = 236;
  const mastW = 16;
  const jibY = 40;
  const jibH = 12;
  const seg = 18;
  const mastTop = jibY + jibH;
  const mastSegs = Math.floor((300 - mastTop) / seg);
  const jibSegs = Math.floor((mastX - 8) / 14);
  const line = { stroke: HAZE_DARK, strokeWidth: 1.4, fill: "none" } as const;
  return (
    <svg viewBox="0 0 330 300" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <g fill={HAZE_DARK}>
        {/* mast: two chords with X bracing */}
        <rect x={mastX} y={mastTop} width="2.5" height={300 - mastTop} />
        <rect x={mastX + mastW - 2.5} y={mastTop} width="2.5" height={300 - mastTop} />
        {Array.from({ length: mastSegs }).map((_, n) => {
          const y = mastTop + n * seg;
          return (
            <g key={n}>
              <rect x={mastX} y={y} width={mastW} height="2" />
              <path d={`M${mastX + 1} ${y}L${mastX + mastW - 1} ${y + seg}M${mastX + mastW - 1} ${y}L${mastX + 1} ${y + seg}`} {...line} strokeWidth={1} />
            </g>
          );
        })}

        {/* jib: top and bottom chords with zig-zag lacing, out to the left */}
        <rect x="8" y={jibY} width={mastX - 8} height="2.5" />
        <rect x="8" y={jibY + jibH - 2.5} width={mastX - 8} height="2.5" />
        <path
          d={`M8 ${jibY + jibH}` + Array.from({ length: jibSegs }).map((_, n) => `L${8 + n * 14 + 7} ${jibY + 1}L${8 + (n + 1) * 14} ${jibY + jibH}`).join("")}
          {...line}
          strokeWidth={1.1}
        />
        <rect x="6" y={jibY - 1} width="4" height={jibH + 2} rx="1" />

        {/* counter-jib with stacked counterweights */}
        <rect x={mastX + mastW} y={jibY + 2} width="62" height="8" />
        {[0, 1, 2].map((n) => (
          <rect key={n} x={mastX + mastW + 34 + n * 9} y={jibY + 10} width="8" height="18" rx="1" />
        ))}

        {/* apex and pendant lines */}
        <path d={`M${mastX} ${jibY}L${mastX + mastW / 2} ${jibY - 34}L${mastX + mastW} ${jibY}Z`} />
        <path d={`M${mastX + mastW / 2} ${jibY - 32}L40 ${jibY}M${mastX + mastW / 2} ${jibY - 32}L130 ${jibY}M${mastX + mastW / 2} ${jibY - 32}L${mastX + mastW + 60} ${jibY + 2}`} {...line} strokeWidth={1} />

        {/* operator cab */}
        <rect x={mastX - 14} y={jibY + jibH} width="20" height="16" rx="2" />
        <rect x={mastX - 11} y={jibY + jibH + 3} width="10" height="7" rx="1" fill="#c9dbe8" />

        {load && (
          <g>
            <rect x="86" y={jibY + jibH} width="16" height="5" rx="1" />
            <path d={`M90 ${jibY + jibH + 5}V${jibY + 92}M98 ${jibY + jibH + 5}V${jibY + 92}`} {...line} strokeWidth={1} />
            <rect x="87" y={jibY + 92} width="14" height="7" rx="2" />
            <path d={`M94 ${jibY + 99}v5`} {...line} strokeWidth={1.6} />
            <path d={`M94 ${jibY + 104}L78 ${jibY + 116}M94 ${jibY + 104}L110 ${jibY + 116}`} {...line} strokeWidth={1} />
            <rect x="72" y={jibY + 116} width="44" height="8" rx="1" />
            <rect x="72" y={jibY + 124} width="44" height="3" fill={HAZE} />
          </g>
        )}
      </g>
    </svg>
  );
}

function SteelFrame({ className = "" }: { className?: string }) {
  const cols = [0, 50, 100, 150, 200];
  const floors = [20, 70, 120, 170, 220];
  return (
    <svg viewBox="0 0 210 280" className={className} aria-hidden>
      <g fill={HAZE}>
        {cols.map((x) => (
          <rect key={x} x={x} y={floors[0]} width="10" height={280 - floors[0]} />
        ))}
        {floors.map((y) => (
          <rect key={y} x="0" y={y} width="210" height="8" />
        ))}
        {floors.slice(2).map((y) => (
          <rect key={`w${y}`} x="10" y={y + 8} width="190" height="42" fill={HAZE_DARK} opacity="0.35" />
        ))}
        <path d="M10 28L50 70M60 28L100 70M160 78L200 120" stroke={HAZE} strokeWidth="4" />
      </g>
    </svg>
  );
}

/**
 * The site hero's sky: sun glow, drifting clouds, distant cranes and the city
 * skyline. `fixed` pins it behind scrolling pages (the hacker portal); the
 * login page uses the default absolute placement.
 */
export function SkyBackdrop({ fixed = false, plain = false }: { fixed?: boolean; plain?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden bg-[linear-gradient(180deg,#a3d1f1_0%,#c3e2f6_34%,#e2f0f7_64%,#f1f4f2_100%)]`}>
      {/* plain: just sky + city, the exact frame the site's Register zoom lands on */}
      {!plain && (
        <div className="sky-enter absolute inset-0">
          <div className="absolute -top-[180px] right-[-120px] size-[760px] rounded-full bg-[radial-gradient(circle,rgba(255,253,240,0.95)_0%,rgba(255,248,214,0.5)_9%,rgba(255,248,214,0.14)_26%,transparent_52%)]" />

          <Cloud className="sky-drift absolute top-[12%] left-[4%] w-[180px] [--drift:70px] [--dur:34s]" />
          <Cloud variant={1} className="sky-drift absolute top-[6%] left-[38%] hidden w-[130px] [--drift:-60px] [--dur:28s] sm:block" />
          <Cloud className="sky-drift absolute top-[22%] right-[8%] hidden w-[150px] [--drift:-50px] [--dur:40s] md:block" />
          <Cloud variant={1} className="sky-drift absolute top-[44%] left-[10%] hidden w-[110px] [--drift:40px] [--dur:46s] lg:block" />

          <TowerCrane className="absolute bottom-[150px] left-[5%] hidden w-[320px] opacity-85 md:block lg:bottom-[200px]" />
          <TowerCrane flip load={false} className="absolute right-[24%] bottom-[200px] hidden w-[220px] opacity-60 lg:block lg:bottom-[250px]" />
          <SteelFrame className="absolute right-[12%] bottom-[150px] hidden w-[150px] opacity-90 md:block lg:bottom-[190px]" />

        </div>
      )}

      {/* The site's Register zoom lands its city exactly here (keep sizes in sync with RegisterTransition.tsx and index.html). */}
      <img src={city} alt="" className="absolute inset-x-0 bottom-0 h-[220px] w-full object-cover object-bottom sm:h-[280px] lg:h-[340px]" />
    </div>
  );
}
