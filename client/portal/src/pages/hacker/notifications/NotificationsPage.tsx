import {
  format,
  formatDistanceToNow,
  isToday,
  isYesterday,
  parseISO,
} from "date-fns";
import { Bell } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { NotificationFeedItem } from "@/types";

import { EmptyState, HackerPage, PageHeader, Panel, PanelRow } from "../components/HackerUI";
import { getNotificationFeed } from "./api";

function groupLabel(date: Date): string {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMMM d");
}

function itemDate(item: NotificationFeedItem): Date {
  return parseISO(item.sent_at ?? item.scheduled_at);
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationFeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const res = await getNotificationFeed(controller.signal);
      if (controller.signal.aborted) return;
      if (res.status === 200 && res.data) {
        setItems(res.data.notifications ?? []);
      }
      setLoading(false);
    };
    load();
    return () => controller.abort();
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, NotificationFeedItem[]>();
    for (const item of items) {
      const label = groupLabel(itemDate(item));
      const list = map.get(label) ?? [];
      list.push(item);
      map.set(label, list);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <HackerPage>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        subtitle="Announcements and updates from the organizers."
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-5" strokeWidth={1.75} />}
          title="You're all caught up"
          body="Announcements from the organizers will show up here."
        />
      ) : (
        <div className="space-y-8">
          {groups.map(([label, groupItems]) => (
            <section key={label}>
              <p className="mb-2.5 text-xs font-bold tracking-[0.14em] text-[#8C8079] uppercase">
                {label}
              </p>
              <Panel className="divide-y divide-[#EFEBE5] overflow-hidden">
                {groupItems.map((item) => {
                  const content = (
                    <PanelRow
                      icon={<Bell className="size-[18px]" strokeWidth={1.75} />}
                      title={item.title}
                      description={item.body}
                      trailing={
                        <span className="shrink-0 self-start pt-0.5 text-xs text-[#2A1715]/40">
                          {formatDistanceToNow(itemDate(item), {
                            addSuffix: true,
                          })}
                        </span>
                      }
                    />
                  );

                  return item.url ? (
                    <a
                      key={item.id}
                      href={item.url}
                      className="block transition-colors hover:bg-[#F7F5F2]"
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={item.id}>{content}</div>
                  );
                })}
              </Panel>
            </section>
          ))}
        </div>
      )}
    </HackerPage>
  );
}
