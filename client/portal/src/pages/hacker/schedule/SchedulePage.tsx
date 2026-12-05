import {
  CalendarDays,
  ChevronDown,
  Clock,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { getLocalTimeZoneLabel } from "@/shared/lib/datetime";
import {
  FALLBACK_TAG_COLOR,
  TAG_COLORS,
  tagColor,
} from "@/shared/lib/schedule-colors";
import { cn } from "@/shared/lib/utils";
import type { ScheduleItem } from "@/types";

import { EmptyState, HackerPage, PageHeader } from "../components/HackerUI";
import { getSchedule, getScheduleDateRange } from "./api";
import { ScheduleTipHost } from "./components/ScheduleTipHost";
import {
  type DayEvent,
  enumerateDays,
  type ScheduleDay,
  toDayEvent,
} from "./utils";

const FILTER_OPTIONS = [
  ...Object.entries(TAG_COLORS).map(([key, color]) => ({ key, ...color })),
  { key: "other", ...FALLBACK_TAG_COLOR },
];

function eventFilterKey(item: ScheduleItem): string {
  for (const tag of item.tags ?? []) {
    if (TAG_COLORS[tag.toLowerCase()]) return tag.toLowerCase();
  }
  return "other";
}

/** "12:30 PM" from minutes-of-day. */
function formatMinutesClock(totalMinutes: number): string {
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const suffix = hour >= 12 ? "PM" : "AM";
  const value = hour % 12 === 0 ? 12 : hour % 12;
  return `${value}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/** "1h 15min" style duration label. */
function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}min`;
  if (hours > 0) return `${hours}h`;
  return `${mins}min`;
}

const DAY_FORMAT = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
});

/**
 * Agenda view (after Luma and Time2book on Mobbin): one section per event day,
 * each event a row with its time on the left and details that expand in place.
 */
export default function SchedulePage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const [rangeRes, scheduleRes] = await Promise.all([
        getScheduleDateRange(controller.signal),
        getSchedule(controller.signal),
      ]);
      if (controller.signal.aborted) return;
      if (rangeRes.status === 200 && rangeRes.data) {
        setStartDate(rangeRes.data.start_date);
        setEndDate(rangeRes.data.end_date);
      }
      if (scheduleRes.status === 200 && scheduleRes.data) {
        setItems(scheduleRes.data.schedule ?? []);
      }
      setLoading(false);
    };
    load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const days = useMemo<ScheduleDay[]>(
    () => enumerateDays(startDate, endDate),
    [startDate, endDate],
  );

  const eventsByDay = useMemo(() => {
    const buckets = new Map<string, DayEvent[]>();
    for (const item of items) {
      if (selectedTags.size > 0 && !selectedTags.has(eventFilterKey(item))) {
        continue;
      }
      const placed = toDayEvent(item);
      if (!placed) continue;
      const list = buckets.get(placed.dateKey) ?? [];
      list.push(placed.event);
      buckets.set(placed.dateKey, list);
    }
    for (const list of buckets.values()) {
      list.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
    }
    return buckets;
  }, [items, selectedTags]);

  const timeZone = useMemo(() => getLocalTimeZoneLabel().abbrev || "your local time", []);
  const visibleDays = days.filter(
    (day) => (eventsByDay.get(day.dateKey)?.length ?? 0) > 0,
  );

  const toggleTag = (key: string) => {
    setSelectedTags((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const filter = (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Filter events"
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
            selectedTags.size > 0
              ? "border-[#6B0000] bg-[#6B0000] text-[#FBF4E8]"
              : "border-[#E6E1DA] bg-white text-[#2A1715] hover:border-[#6B0000]/30",
          )}
        >
          <SlidersHorizontal className="size-4" strokeWidth={2} />
          {selectedTags.size > 0 ? `Filter · ${selectedTags.size}` : "Filter"}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-60 rounded-2xl border border-[#E6E1DA] bg-white p-1.5 text-[#2A1715]"
      >
        {FILTER_OPTIONS.map(({ key, label, color }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#F4F1EC]"
          >
            <span className="flex items-center gap-3">
              <span
                className="size-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-sm font-medium">{label}</span>
            </span>
            <Checkbox
              checked={selectedTags.has(key)}
              onCheckedChange={() => toggleTag(key)}
              aria-label={`Filter by ${label}`}
            />
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );

  return (
    <HackerPage>
      <ScheduleTipHost ready={!loading && items.length > 0} />

      <PageHeader
        eyebrow="Event"
        title="Schedule"
        subtitle={`All times in ${timeZone}. Tap an event for details.`}
        action={filter}
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : visibleDays.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-5" strokeWidth={1.75} />}
          title={
            selectedTags.size > 0 ? "No matching events" : "Schedule coming soon"
          }
          body={
            selectedTags.size > 0
              ? "Try clearing a filter."
              : "The schedule hasn't been posted yet. Check back soon."
          }
        />
      ) : (
        <div className="space-y-10">
          {visibleDays.map((day) => (
            <section key={day.dateKey}>
              <div className="mb-3 flex items-baseline gap-2.5 border-b border-[#E6E1DA] pb-2.5">
                <h2 className="font-sage text-[22px] leading-none text-[#6B0000] uppercase">
                  {DAY_FORMAT.format(day.date)}
                </h2>
                <span className="text-sm font-semibold text-[#2A1715]/50">
                  {DATE_FORMAT.format(day.date)}
                </span>
              </div>

              <ol className="space-y-2.5">
                {(eventsByDay.get(day.dateKey) ?? []).map(
                  ({ item, startMin, endMin }) => {
                    const tags = item.tags ?? [];
                    const known = tagColor(tags);
                    const highlight = tags.includes("highlight");
                    // Untyped events get the StackHack palette rather than
                    // Harp's grey "Other"; key moments are marked in gold.
                    const color =
                      known === FALLBACK_TAG_COLOR
                        ? {
                            color: highlight ? "#F0A500" : "#6B0000",
                            label: highlight ? "Key moment" : "",
                          }
                        : known;
                    const open = openId === item.id;
                    const start = Date.parse(item.start_time);
                    const end = Date.parse(item.end_time);
                    const live = now >= start && now < end;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : item.id)}
                          aria-expanded={open}
                          className={cn(
                            "group flex w-full gap-4 rounded-2xl border bg-white p-4 text-left transition-colors md:gap-6 md:px-5",
                            open
                              ? "border-[#6B0000]/40"
                              : "border-[#E6E1DA] hover:border-[#6B0000]/25",
                          )}
                        >
                          <div className="w-[72px] shrink-0 pt-0.5 md:w-20">
                            <p className="text-[15px] font-bold text-[#2A1715] tabular-nums">
                              {formatMinutesClock(startMin)}
                            </p>
                            <p className="text-xs text-[#2A1715]/45 tabular-nums">
                              {formatDuration(endMin - startMin)}
                            </p>
                          </div>
                          <span
                            aria-hidden
                            className="w-1 shrink-0 self-stretch rounded-full"
                            style={{ backgroundColor: color.color }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-[15px] font-semibold text-[#2A1715] md:text-base">
                                {item.event_name}
                              </p>
                              <ChevronDown
                                className={cn(
                                  "mt-0.5 size-4 shrink-0 text-[#2A1715]/35 transition-transform",
                                  open && "rotate-180",
                                )}
                              />
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#2A1715]/55">
                              {live && (
                                <span className="rounded-full bg-[#F0A500] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#2A1715] uppercase">
                                  Happening now
                                </span>
                              )}
                              {item.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="size-3.5" strokeWidth={2} />
                                  {item.location}
                                </span>
                              )}
                              {color.label && (
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    className="size-2 rounded-full"
                                    style={{ backgroundColor: color.color }}
                                  />
                                  {color.label}
                                </span>
                              )}
                            </div>
                            {open && (
                              <div className="mt-3 space-y-2 border-t border-[#EFEBE5] pt-3 text-[14px] text-[#2A1715]/70">
                                <p className="inline-flex items-center gap-2">
                                  <Clock className="size-3.5" strokeWidth={2} />
                                  {formatMinutesClock(startMin)} –{" "}
                                  {formatMinutesClock(endMin)}
                                </p>
                                <p className="leading-relaxed whitespace-pre-line">
                                  {item.description ||
                                    "More details will be shared closer to the event."}
                                </p>
                              </div>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  },
                )}
              </ol>
            </section>
          ))}
        </div>
      )}
    </HackerPage>
  );
}
