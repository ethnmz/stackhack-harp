import { Forklift } from "./Machines";
import { C } from "./palette";
import { Barrier, Cone, Pallet, Toolbox } from "./Props";
import { HangingBeam } from "./Structures";
import { PendantLamp, Racking, Truss } from "./Warehouse";

/**
 * The site's Prizes warehouse as a fixed backdrop behind every hacker page:
 * corrugated wall with high windows and bay signs, roof truss with lamps and
 * a hanging beam, a racking unit on each side, a hazard-striped
 * kick plate, and a concrete floor with a forklift, pallets, a barrier and
 * tools. Pages scroll over it on their cream sheet.
 */

const FLOOR = 130;

function BaySign({ label, className = "" }: { label: string; className?: string }) {
  return (
    <svg viewBox="0 0 150 74" className={`illo ${className}`} aria-hidden>
      <rect x="2" y="2" width="146" height="70" rx="10" fill={C.maroon} />
      <rect x="8" y="8" width="134" height="58" rx="7" fill="none" stroke={C.gold} strokeWidth="2.5" />
      {[16, 134].map((cx) => (
        <circle key={cx} cx={cx} cy="16" r="2.6" fill={C.maroonDark} />
      ))}
      <text
        x="75"
        y="49"
        textAnchor="middle"
        fill={C.gold}
        style={{ fontFamily: "'Les Flos Sage', sans-serif", fontSize: 28 }}
      >
        {label}
      </text>
    </svg>
  );
}

function ExitSign({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 40" className={`illo ${className}`} aria-hidden>
      <rect x="0" y="0" width="96" height="40" rx="6" fill={C.teal} />
      <rect x="4" y="4" width="88" height="32" rx="4" fill="none" stroke={C.tealLight} strokeWidth="1.5" />
      <text
        x="48"
        y="28"
        textAnchor="middle"
        fill={C.cream}
        style={{ fontFamily: "'Les Flos Sage', sans-serif", fontSize: 20 }}
      >
        EXIT
      </text>
    </svg>
  );
}

function SafetyBoard({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={`illo ${className}`} aria-hidden>
      <rect x="0" y="0" width="120" height="150" rx="8" fill={C.cream} />
      <rect x="0" y="0" width="120" height="34" rx="8" fill={C.gold} />
      <rect x="0" y="26" width="120" height="8" fill={C.gold} />
      <text
        x="60"
        y="24"
        textAnchor="middle"
        fill={C.maroon}
        style={{ fontFamily: "'Les Flos Sage', sans-serif", fontSize: 15 }}
      >
        SAFETY FIRST
      </text>
      <path d="M60 46L88 96H32Z" fill={C.gold} stroke={C.maroon} strokeWidth="4" strokeLinejoin="round" />
      <rect x="57" y="62" width="6" height="18" rx="2" fill={C.maroon} />
      <circle cx="60" cy="87" r="3.4" fill={C.maroon} />
      {[110, 122, 134].map((y, n) => (
        <rect key={y} x="18" y={y} width={n === 2 ? 56 : 84} height="5" rx="2.5" fill={C.creamDark} />
      ))}
    </svg>
  );
}

export function WarehouseBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="warehouse absolute inset-0" />

      {/* high clerestory windows under the roof */}
      <div className="absolute inset-x-0 top-[58px] hidden h-[46px] border-y-[5px] border-[#8a949e] bg-[repeating-linear-gradient(90deg,#8a949e_0_5px,#dbe8ef_5px_40px,#8a949e_40px_44px,#e9f2f6_44px_80px,#8a949e_80px_85px,transparent_85px_150px)] opacity-90 md:block" />

      <Truss className="absolute inset-x-0 top-[10px] hidden h-[40px] w-full md:block" />

      <div className="hidden xl:block">
        <PendantLamp cord={60} className="lamp-sway absolute top-[44px] left-[22%] w-[130px]" />
        <PendantLamp
          cord={60}
          className="lamp-sway absolute top-[44px] right-[13%] w-[130px]"
          style={{ animationDelay: "-2.5s" }}
        />
        <HangingBeam cable={60} className="absolute top-[48px] right-[1%] w-[140px]" />
      </div>

      {/* wall signage in the side gutters */}
      <div className="hidden 2xl:block">
        <BaySign label="BAY 27" className="absolute top-[150px] left-[calc(var(--sidebar-width,16rem)+2rem)] w-[140px]" />
        <ExitSign className="absolute top-[150px] right-[1%] w-[62px]" />
        <SafetyBoard className="absolute top-[128px] right-[6.5%] w-[70px]" />
      </div>

      {/* two racking units, one on each side, as on the site's Prizes section */}
      <div className="hidden lg:block">
        <Racking
          className="absolute left-[calc(var(--sidebar-width,16rem)+1rem)] w-[210px]"
          style={{ bottom: FLOOR - 10 }}
        />
        <Racking flip className="absolute right-[1%] w-[210px]" style={{ bottom: FLOOR - 10 }} />
      </div>

      {/* kick plate along the bottom of the wall, with a hazard stripe */}
      <div className="absolute inset-x-0 h-[34px] bg-[#9aa3ab]" style={{ bottom: FLOOR }}>
        <div className="absolute inset-x-0 top-0 h-[8px] bg-[repeating-linear-gradient(135deg,#F0A500_0_14px,#2A0A05_14px_28px)] opacity-80" />
      </div>

      {/* concrete floor with the yellow lane line */}
      <div
        className="absolute inset-x-0 bottom-0"
        style={{
          height: FLOOR,
          background:
            "linear-gradient(180deg, #848b92 0, #848b92 8px, #b3b8bc 8px, #aeb3b7 45%, #a9afb2 100%)",
        }}
      >
        <div className="absolute inset-x-0 top-[36px] h-[7px] bg-[repeating-linear-gradient(90deg,#F0A500_0_70px,transparent_70px_110px)] opacity-85" />
        <div className="absolute inset-x-0 bottom-[22px] h-[3px] bg-[#9ea4a9]" />
      </div>

      {/* floor props */}
      <div className="absolute right-0 bottom-[14px] left-0 hidden md:block md:left-[var(--sidebar-width,16rem)]">
        <div className="mx-auto flex max-w-[1500px] items-end justify-between px-6">
          <div className="flex items-end gap-3">
            <Forklift className="forklift-run w-[130px] [--travel:220px]" />
          </div>
          <div className="hidden items-end gap-3 lg:flex">
            <Barrier className="w-[110px]" />
            <Cone className="w-[30px]" />
          </div>
          <div className="flex items-end gap-2">
            <Toolbox className="hidden w-[70px] lg:block" />
            <Cone className="w-[34px]" />
            <Pallet boxes={2} className="hidden w-[110px] xl:block" />
            <Pallet className="w-[130px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
