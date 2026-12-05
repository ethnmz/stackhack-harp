import { type ReactNode, useEffect, useState } from "react";

/**
 * Home's greeting, set straight onto the warehouse wall like the site's
 * section headings: big Les Flos title, a countdown in white tiles.
 */

const PARTS = [
  { key: "days", label: "Days", ms: 86_400_000 },
  { key: "hrs", label: "Hrs", ms: 3_600_000 },
  { key: "min", label: "Min", ms: 60_000 },
] as const;

function Countdown({ target }: { target: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  let left = Math.max(0, target - now);
  if (left === 0) {
    return (
      <p className="font-sage text-xl text-[#6B0000] uppercase">
        Hacking is live
      </p>
    );
  }
  const values = PARTS.map(({ key, label, ms }) => {
    const value = Math.floor(left / ms);
    left -= value * ms;
    return { key, label, value };
  });

  return (
    <div className="flex gap-2.5" aria-label="Time until kickoff">
      {values.map(({ key, label, value }) => (
        <div
          key={key}
          className="flex w-[66px] flex-col items-center rounded-2xl border border-[#E6E1DA] bg-white pt-2.5 pb-2 shadow-[0_5px_0_rgba(70,80,92,0.18)] md:w-[76px]"
        >
          <span className="font-sage text-[28px] leading-none text-[#6B0000] tabular-nums md:text-[34px]">
            {String(value).padStart(2, "0")}
          </span>
          <span className="font-sage mt-1 text-[10px] tracking-[0.1em] text-[#6B0000]/50 uppercase">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function WarehouseWelcome({
  eyebrow,
  title,
  subtitle,
  startsAt,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  startsAt?: number | null;
}) {
  return (
    <section className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-sage mb-2 text-[13px] tracking-[0.1em] text-[#6B0000]/60 uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="font-sage text-[40px] leading-[0.92] text-[#6B0000] uppercase md:text-[56px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 max-w-md text-[15px] leading-relaxed font-medium text-[#6B0000]/75">
            {subtitle}
          </p>
        )}
        {startsAt != null && (
          <div className="mt-5">
            <Countdown target={startsAt} />
          </div>
        )}
      </div>
    </section>
  );
}
