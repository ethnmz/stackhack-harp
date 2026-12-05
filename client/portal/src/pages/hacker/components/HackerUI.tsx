import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { cn } from "@/shared/lib/utils";

/**
 * Shared layout pieces for the hacker pages, so every page lines up the same
 * way: one centred column, a page header with the StackHack display face, and
 * content grouped into white panels (layouts after Luma, Partiful and
 * Spellbook on Mobbin).
 */

export function HackerPage({
  children,
  className,
  wide = false,
}: {
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) {
  // Content sits on a cream sheet so text never lands on the busy
  // warehouse backdrop; the warehouse stays visible around it.
  return (
    <div
      className={cn(
        "mx-auto w-full px-3 pt-4 pb-10 text-[#2A1715] md:px-8 md:pt-[72px]",
        wide ? "max-w-[66rem]" : "max-w-[52rem]",
      )}
    >
      <div className={cn("hacker-sheet px-5 py-6 md:px-9 md:py-9", className)}>
        {children}
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-sage mb-1.5 text-[12px] tracking-[0.1em] text-[#6B0000]/60 uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="font-sage text-[32px] leading-[0.95] text-[#6B0000] uppercase md:text-[40px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#2A1715]/75">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </header>
    </>
  );
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E6E1DA] bg-white shadow-[0_6px_0_rgba(70,80,92,0.12),0_18px_30px_-18px_rgba(42,23,21,0.35)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-sage text-[16px] tracking-[0.02em] text-[#2A1715] uppercase">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function SeeAll({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[#8C8079] transition-colors hover:text-[#6B0000]"
    >
      See all
      <ChevronRight className="size-3.5" strokeWidth={2.25} />
    </Link>
  );
}

/** A row inside a Panel: icon, label/description, trailing slot or chevron. */
export function PanelRow({
  icon,
  title,
  description,
  trailing,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 px-4 py-3.5 md:px-5",
        className,
      )}
    >
      {icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F1EC] text-[#6B0000]">
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-[#2A1715]">{title}</p>
        {description && (
          <p className="mt-0.5 text-[13px] leading-snug text-[#2A1715]/55">
            {description}
          </p>
        )}
      </div>
      {trailing}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body?: string;
}) {
  return (
    <Panel className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F1EC] text-[#6B0000]">
        {icon}
      </span>
      <p className="font-sage mt-4 text-lg text-[#6B0000] uppercase">{title}</p>
      {body && (
        <p className="mt-1 max-w-sm text-sm text-[#2A1715]/55">{body}</p>
      )}
    </Panel>
  );
}
