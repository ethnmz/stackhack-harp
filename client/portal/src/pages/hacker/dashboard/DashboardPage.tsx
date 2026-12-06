import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  ChevronRight,
  Mail,
  MessageSquare,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

import { CelebrationEffect } from "@/components/CelebrationEffect";
import { HackerPageLoader } from "@/components/HackerPageLoader";
import { getRequest } from "@/shared/lib/api";
import { parseDateOnly } from "@/shared/lib/datetime";
import { hackerLinkIcon } from "@/shared/lib/hacker-link-icons";
import type { Application, HackerLink, NotificationFeedItem } from "@/types";

import { ApplicationStatusCards } from "../components/ApplicationStatusCards";
import { WelcomeHeader } from "../components/WelcomeHeader";
import {
  HackerPage,
  Panel,
  PanelRow,
  SectionTitle,
  SeeAll,
} from "../components/HackerUI";
import { fetchHackerPackURL } from "../hacker-pack/api";
import { getNotificationFeed } from "../notifications/api";
import type { HackathonConfig } from "./api";
import {
  fetchApplicationsEnabled,
  fetchHackathonConfig,
  fetchHackerLinks,
} from "./api";

interface ImportantDate {
  month: string;
  day: string;
  label: string;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Unconfigured dates are simply omitted rather than shown as placeholders.
function importantDates(config: HackathonConfig | null): ImportantDate[] {
  if (!config) return [];
  return (
    [
      { value: config.application_due_date, label: "App due" },
      { value: config.start_date ?? "", label: "Kickoff" },
    ] as const
  ).flatMap(({ value, label }) => {
    const date = parseDateOnly(value);
    if (!date) return [];
    return [
      {
        month: MONTHS[date.getMonth()],
        day: String(date.getDate()).padStart(2, "0"),
        label,
      },
    ];
  });
}

interface QuickLink {
  label: string;
  icon: LucideIcon;
  href?: string;
  to?: string;
}

const QUICK_LINKS: Omit<QuickLink, "href">[] = [
  { label: "Hacker Pack", icon: BookOpen, to: "/app/hacker-pack" },
  { label: "Find a team", icon: Users, to: "/app/teams" },
  { label: "FAQ", icon: MessageSquare, to: "/app/faq" },
  { label: "Contact", icon: Mail },
];

// Pre-decision states for the neutral hackathon card. Once a decision exists
// the dashboard renders the shared status cards instead, so the decided
// branch here is just a fallback.
function dashboardStatus(application: Application | null): {
  label: string;
  color: string;
} {
  if (!application)
    return {
      label: "Not started",
      color: "border border-[#E6E1DA] bg-[#F4F1EC] text-[#2A1715]/70",
    };
  switch (application.status) {
    case "draft":
      return {
        label: "In progress",
        color: "border border-[#6B0000]/15 bg-[#6B0000]/5 text-[#6B0000]",
      };
    case "submitted":
      return {
        label: "Under review",
        color: "border border-[#F0A500]/40 bg-[#F0A500]/15 text-[#7A4E00]",
      };
    default:
      return {
        label: "Decisions are out",
        color: "bg-[#6B0000] text-white",
      };
  }
}

function completionPercent(application: Application | null): number {
  if (!application) return 0;
  if (application.status !== "draft") return 100;
  const fields = application.application_schema ?? [];
  if (fields.length === 0) return 0;
  const responses = application.responses ?? {};
  const filled = fields.filter((f) => {
    const value = responses[f.id];
    if (value == null) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    return true;
  }).length;
  return Math.round((filled / fields.length) * 100);
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [application, setApplication] = useState<Application | null>(null);
  const [feed, setFeed] = useState<NotificationFeedItem[]>([]);
  const [hackerPackURL, setHackerPackURL] = useState("");
  const [config, setConfig] = useState<HackathonConfig | null>(null);
  const [hackerLinks, setHackerLinks] = useState<HackerLink[]>([]);
  const [applicationsEnabled, setApplicationsEnabled] = useState<
    boolean | null
  >(null);
  // The card's copy and its call to action both depend on data that arrives
  // after mount, so the skeleton stays up until the first load settles —
  // otherwise a closed portal briefly renders "Continue" and a hacker can
  // click through to the wizard before the flag lands.
  const [loading, setLoading] = useState(true);

  // Grab the "justSubmitted" ID from navigation state then clear it
  // so back-navigation doesn't re-trigger the submit celebration.
  const justSubmittedId = (location.state as { justSubmitted?: string })
    ?.justSubmitted;
  useEffect(() => {
    if (justSubmittedId) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [justSubmittedId, navigate, location.pathname]);

  const hackathonName = config?.hackathon_name || "Hackathon";
  const contactEmail = config?.contact_email ?? "";

  // Desktop browsers with no registered mail handler make the mailto: link a
  // dead click, so also copy the address and confirm it. The href still fires
  // for anyone who does have a mail client.
  const handleCopyEmail = useCallback(async () => {
    if (!contactEmail) return;
    try {
      await navigator.clipboard.writeText(contactEmail);
      toast(`Copied ${contactEmail} to clipboard`);
    } catch {
      // Clipboard unavailable (insecure context or denied) — mailto: handles it
    }
  }, [contactEmail]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      const [appRes, feedRes, packRes, configRes, enabledRes, linksRes] =
        await Promise.all([
          getRequest<Application>(
            "/applications/me",
            "application",
            controller.signal,
          ),
          getNotificationFeed(controller.signal),
          fetchHackerPackURL(controller.signal),
          fetchHackathonConfig(controller.signal),
          fetchApplicationsEnabled(controller.signal),
          fetchHackerLinks(controller.signal),
        ]);
      if (controller.signal.aborted) return;
      if (appRes.status === 200 && appRes.data) {
        setApplication(appRes.data);
      }
      if (feedRes.status === 200 && feedRes.data) {
        setFeed(feedRes.data.notifications ?? []);
      }
      if (packRes.status === 200 && packRes.data) {
        setHackerPackURL(packRes.data.url.trim());
      }
      if (configRes.status === 200 && configRes.data) {
        setConfig(configRes.data);
      }
      if (enabledRes.status === 200 && enabledRes.data) {
        setApplicationsEnabled(enabledRes.data.enabled);
      }
      if (linksRes.status === 200 && linksRes.data) {
        setHackerLinks(
          [...linksRes.data.hacker_links]
            .filter((l) => l.url.trim() !== "")
            .sort((a, b) => a.display_order - b.display_order),
        );
      }
      setLoading(false);
    };
    load();
    return () => controller.abort();
  }, []);

  const dates = importantDates(config);
  const percent = completionPercent(application);
  const isDraft = !application || application.status === "draft";
  // Decided applications skip the neutral hackathon card entirely and show
  // the shared status cards (decision, RSVP, travel) right on the dashboard.
  const decided =
    application != null &&
    application.status !== "draft" &&
    application.status !== "submitted";
  // Closing applications only changes the card for hackers who haven't
  // submitted yet — a submitted application keeps showing its review state.
  const applicationsClosed = applicationsEnabled === false && isDraft;
  const status = applicationsClosed
    ? {
        label: "Applications closed",
        color: "border border-[#3A0000]/15 bg-[#3A0000]/5 text-[#2A1715]/60",
      }
    : dashboardStatus(application);
  const statusSubtext = isDraft
    ? `Application ${percent}% complete`
    : application?.status === "submitted"
      ? "Your application is under review"
      : null;

  const notifications =
    feed.length > 0
      ? feed.slice(0, 3).map((n) => ({
          title: n.title,
          body: n.body,
        }))
      : [
          applicationsClosed
            ? {
                title: "Applications closed",
                body: "The portal is not accepting submissions right now",
              }
            : application?.status === "draft"
              ? {
                  title: "Application progress saved",
                  body: "You can pick up where you left off",
                }
              : application?.status === "submitted"
                ? {
                    title: "Application under review",
                    body: "We'll email you when decisions are out",
                  }
                : application
                  ? {
                      title: "Decisions are out",
                      body: "View your status to see your decision",
                    }
                  : {
                      title: "Start your application",
                      body: `Applications for ${hackathonName} are open`,
                    },
        ];

  // Continues the route's Suspense fallback so the skeleton doesn't blink out
  // between the chunk resolving and the dashboard data arriving.
  if (loading) {
    return <HackerPageLoader />;
  }

  const firstName =
    typeof application?.responses?.first_name === "string"
      ? application.responses.first_name.trim()
      : "";
  const eventDate = parseDateOnly(config?.start_date ?? "");
  const eventDateLabel = eventDate
    ? eventDate.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const linkRows = [
    ...QUICK_LINKS.filter(
      ({ to, label }) =>
        (to !== "/app/hacker-pack" || hackerPackURL) &&
        (label !== "Contact" || contactEmail),
    ).map(({ label, icon, to }) => ({
      key: label,
      label,
      Icon: icon,
      to,
      href: label === "Contact" ? `mailto:${contactEmail}` : undefined,
      external: false,
    })),
    ...hackerLinks.map((link) => ({
      key: link.id,
      label: link.label,
      Icon: hackerLinkIcon(link.icon),
      to: undefined,
      href: link.url,
      external: true,
    })),
  ];

  return (
    <HackerPage wide>
      {/* Submit celebration: fires when the user was just redirected from submit */}
      {application && justSubmittedId === application.id && (
        <CelebrationEffect id={application.id} type="submit" />
      )}

      <WelcomeHeader
        eyebrow={hackathonName}
        title={firstName ? `Welcome, ${firstName}` : "Welcome, hacker"}
        subtitle={
          eventDateLabel
            ? `${eventDateLabel}. Everything you need for the event lives here.`
            : "Everything you need for the event lives here."
        }
        startsAt={eventDate ? eventDate.getTime() + 10 * 3_600_000 : null}
      />

      {/* Once a decision exists the dashboard shows the full status card
          cluster (decision, RSVP, travel); before that it keeps the
          application card. */}
      {decided ? (
        <ApplicationStatusCards application={application} />
      ) : (
        <Panel className="overflow-hidden">
          <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <div className="min-w-0 flex-1">
              <span
                className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide ${status.color}`}
              >
                {status.label}
              </span>
              <h2 className="font-sage mt-3 text-[22px] leading-tight text-[#6B0000] uppercase">
                Your application
              </h2>
              {applicationsClosed ? (
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#2A1715]/65">
                  Applications aren&rsquo;t open yet. Check back soon.
                  {application?.status === "draft" &&
                    " Your draft is saved and will be here when they open."}
                  {contactEmail && (
                    <>
                      {" "}
                      Questions? Email{" "}
                      <a
                        href={`mailto:${contactEmail}`}
                        onClick={handleCopyEmail}
                        className="font-semibold text-[#6B0000] underline underline-offset-2"
                      >
                        {contactEmail}
                      </a>
                      .
                    </>
                  )}
                </p>
              ) : (
                statusSubtext && (
                  <p className="mt-1.5 text-sm text-[#2A1715]/65">
                    {statusSubtext}
                  </p>
                )
              )}
              {!applicationsClosed && isDraft && (
                <div className="mt-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-[#EFEBE5]">
                  <div
                    className="h-2 rounded-full bg-[#F0A500] transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              )}
            </div>
            {!applicationsClosed && (
              <Link
                to={isDraft ? "/app/apply" : "/app/application"}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-[#6B0000] px-6 text-sm font-semibold text-[#FBF4E8] shadow-[0_4px_0_#3A0000] transition-transform hover:-translate-y-px active:translate-y-0.5 active:shadow-[0_2px_0_#3A0000] md:self-center"
              >
                {isDraft ? (percent > 0 ? "Continue application" : "Start application") : "View submission"}
                <ChevronRight className="size-4" strokeWidth={2} />
              </Link>
            )}
          </div>
        </Panel>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        {/* Updates */}
        <section>
          <SectionTitle action={<SeeAll to="/app/notifications" />}>
            Updates
          </SectionTitle>
          <Panel className="divide-y divide-[#EFEBE5]">
            {notifications.map((n) => (
              <PanelRow
                key={n.title}
                icon={<Bell className="size-[18px]" strokeWidth={1.75} />}
                title={n.title}
                description={n.body}
              />
            ))}
          </Panel>
        </section>

        <div className="space-y-8">
          {/* Key dates */}
          {dates.length > 0 && (
            <section>
              <SectionTitle action={<SeeAll to="/app/schedule" />}>
                Key dates
              </SectionTitle>
              <Panel className="divide-y divide-[#EFEBE5]">
                {dates.map((d) => (
                  <div key={d.label} className="flex items-center gap-4 px-4 py-3.5 md:px-5">
                    <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-[#F4F1EC] py-1.5">
                      <span className="text-[10px] font-bold tracking-widest text-[#8C8079] uppercase">
                        {d.month}
                      </span>
                      <span className="font-sage text-xl leading-none text-[#6B0000]">
                        {d.day}
                      </span>
                    </div>
                    <p className="text-[15px] font-semibold text-[#2A1715]">
                      {d.label === "App due" ? "Applications due" : d.label === "Kickoff" ? "Hacking day" : d.label}
                    </p>
                  </div>
                ))}
              </Panel>
            </section>
          )}

          {/* Quick links */}
          {linkRows.length > 0 && (
            <section>
              <SectionTitle>Quick links</SectionTitle>
              <Panel className="divide-y divide-[#EFEBE5] overflow-hidden">
                {linkRows.map(({ key, label, Icon, to, href, external }) => {
                  const row = (
                    <PanelRow
                      icon={<Icon className="size-[18px]" strokeWidth={1.75} />}
                      title={label}
                      trailing={
                        external ? (
                          <ArrowUpRight className="size-4 text-[#2A1715]/35" />
                        ) : (
                          <ChevronRight className="size-4 text-[#2A1715]/35" />
                        )
                      }
                      className="transition-colors hover:bg-[#F7F5F2]"
                    />
                  );
                  return to ? (
                    <Link key={key} to={to} className="block">
                      {row}
                    </Link>
                  ) : (
                    <a
                      key={key}
                      href={href}
                      className="block"
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : { onClick: handleCopyEmail })}
                    >
                      {row}
                    </a>
                  );
                })}
              </Panel>
            </section>
          )}
        </div>
      </div>
    </HackerPage>
  );
}
