import type { LucideIcon } from "lucide-react";
import { Bell, CalendarDays, House, ScanLine, User, Users } from "lucide-react";
import { useLayoutEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

import { InstallPromptHost } from "@/components/InstallPromptHost";
import { PushPromptHost } from "@/components/PushPromptHost";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavSection, NavUser } from "@/pages/admin/_shared";
import mark from "@/assets/stackhack-mark.webp";
import { SkyBackdrop } from "@/pages/public/components/SkyBackdrop";
import { cn } from "@/shared/lib/utils";
import { useUserStore } from "@/shared/stores";

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Home", to: "/app", icon: House, end: true },
  { label: "Scan", to: "/app/scan", icon: ScanLine, end: false },
  { label: "Schedule", to: "/app/schedule", icon: CalendarDays, end: false },
  { label: "Teams", to: "/app/teams", icon: Users, end: false },
  { label: "Notifications", to: "/app/notifications", icon: Bell, end: false },
  { label: "Profile", to: "/app/profile", icon: User, end: false },
];

const SIDEBAR_NAV = NAV_ITEMS.map(({ label, to, icon, end }) => ({
  name: label,
  url: to,
  icon,
  end,
}));

// Uniform inset (rem) applied on every side of the bottom-nav bubble so the
// gap around the active bubble is identical top/bottom/left/right. Matches the
// bar's padding (p-[BOTTOM_NAV_PAD]) and the bubble's inset-y.
const BOTTOM_NAV_PAD = 0.375;

function activeIndex(pathname: string): number {
  return NAV_ITEMS.findIndex((item) =>
    item.end
      ? pathname === item.to
      : pathname === item.to || pathname.startsWith(item.to + "/"),
  );
}

function HackerSidebar() {
  const { user } = useUserStore();
  const location = useLocation();

  const userData = {
    name: "Hacker",
    email: user?.email || "",
    avatar: user?.profilePictureUrl || "",
  };

  return (
    <Sidebar
      collapsible="icon"
      variant="inset"
      className="hacker-zero-sidebar hidden md:flex"
    >
      <SidebarHeader>
        <a
          href="/app"
          className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <img src={mark} alt="" aria-hidden className="size-8 shrink-0" />
          <span className="font-sage text-[19px] leading-none text-[#6B0000] uppercase group-data-[collapsible=icon]:hidden">
            Stack<span className="text-[#F0A500]">Hack</span>
          </span>
        </a>
      </SidebarHeader>
      <SidebarContent>
        <NavSection
          label="Menu"
          items={SIDEBAR_NAV}
          currentPath={location.pathname}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export default function HackerLayout() {
  const location = useLocation();

  const index = activeIndex(location.pathname);
  const hasActive = index >= 0;

  // The application wizard has its own fixed bottom bar, so the mobile tab
  // bar is hidden there to avoid overlap.
  const hideMobileNav = location.pathname.startsWith("/app/apply");

  // Radix dialogs and menus render into document.body rather than inside the
  // layout wrapper. Scope the same hacker theme to those portals while this
  // layout is mounted, then remove it before entering an admin/public route.
  useLayoutEffect(() => {
    document.body.classList.add("hacker-zero-portals");
    return () => document.body.classList.remove("hacker-zero-portals");
  }, []);

  return (
    <SidebarProvider className="hacker-zero-theme isolate min-h-svh bg-transparent text-[#2A1715]">
      <SkyBackdrop fixed />
      {/* Onboarding prompts live here, not in providers.tsx, so they never
          appear on the admin portal or the public auth pages. */}
      <InstallPromptHost />
      <PushPromptHost />
      <HackerSidebar />

      {/* Page content */}
      <SidebarInset
        className={cn(
          "zero-hacker-surface bg-transparent md:shadow-none",
          hideMobileNav ? "pb-0" : "pb-24 md:pb-0",
          "md:pb-32",
        )}
      >
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </SidebarInset>

      {/* Mobile bottom tab bar */}
      <div
        className={cn(
          "fixed inset-x-4 bottom-4 z-40 md:hidden",
          hideMobileNav && "hidden",
        )}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <nav
          className="relative flex rounded-full bg-[#6B0000] shadow-[0_6px_0_#3A0000,0_14px_24px_-10px_rgba(58,0,0,0.5)] backdrop-blur-sm"
          style={{ padding: `${BOTTOM_NAV_PAD}rem` }}
        >
          {hasActive && (
            <span
              aria-hidden
              className="pointer-events-none absolute rounded-full bg-[#FBF4E8] transition-all duration-300 ease-out"
              style={{
                top: `${BOTTOM_NAV_PAD}rem`,
                bottom: `${BOTTOM_NAV_PAD}rem`,
                left: `calc(${BOTTOM_NAV_PAD}rem + ${index} * (100% - ${2 * BOTTOM_NAV_PAD}rem) / ${NAV_ITEMS.length})`,
                width: `calc((100% - ${2 * BOTTOM_NAV_PAD}rem) / ${NAV_ITEMS.length})`,
              }}
            />
          )}
          {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition-colors active:scale-[0.98]",
                  isActive ? "text-[#6B0000]" : "text-[#FBF4E8]/75",
                )
              }
            >
              <Icon className="size-5" strokeWidth={1.5} />
              <span className="text-[10px] font-light">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </SidebarProvider>
  );
}
