"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { BrandMark } from "@/components/brand-mark";
import { authClient } from "@/lib/auth-client";
import { hasStaffRole, normalizeRole, roleLabel } from "@/lib/roles";

type SessionUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
};

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType;
};

const staffNavGroups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Manage",
    items: [
      { href: "/dashboard", label: "Overview", icon: OverviewIcon },
      { href: "/dashboard/users", label: "Users & roles", icon: UsersIcon },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/dashboard/stations", label: "Stations & routes", icon: RoutesIcon },
      { href: "/dashboard/trains", label: "Trains & schedules", icon: TrainIcon, },
      
    ],
  },
  {
    label: "Oversight",
    items: [
      { href: "/dashboard/bookings", label: "All bookings", icon: TicketIcon },
      { href: "/dashboard/exceptions", label: "Exceptions", icon: AlertIcon },
    ],
  },
  {
    label: "Tools",
    items: [{ href: "/dashboard/chat", label: "Assistant", icon: ChatIcon }],
  },
];

const passengerNavGroups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Passenger",
    items: [
      { href: "/dashboard", label: "Overview", icon: OverviewIcon },
      { href: "/dashboard/chat", label: "Assistant", icon: ChatIcon },
    ],
  },
];

function OverviewIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" />
      <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" />
      <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" />
      <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="7.2" cy="7" r="2.7" />
      <path d="M2.6 16.4c0-2.6 2-4.7 4.6-4.7s4.6 2.1 4.6 4.7" strokeLinecap="round" />
      <path d="M13.4 6.1a2.4 2.4 0 0 1 0 4.6M14.8 11.9c1.6.5 2.7 1.9 2.7 3.7" strokeLinecap="round" />
    </svg>
  );
}

function RoutesIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="4.5" cy="15.5" r="1.8" />
      <circle cx="15.5" cy="4.5" r="1.8" />
      <path d="M6.1 14.1c4.5-1 3.4-7.4 7.8-8.4" strokeLinecap="round" />
      <path d="M4.5 11.5v-2M15.5 8.5v2" strokeLinecap="round" />
    </svg>
  );
}

function TrainIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="4.5" y="2.8" width="11" height="11.2" rx="2.5" />
      <path d="M4.8 9.1h10.4M7 17l1.4-2.9M13 17l-1.4-2.9" strokeLinecap="round" />
      <circle cx="7.5" cy="11.6" r=".8" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="11.6" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TicketIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 6.2A1.7 1.7 0 0 1 4.7 4.5h10.6A1.7 1.7 0 0 1 17 6.2v1.4a2.4 2.4 0 0 0 0 4.8v1.4a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 13.8v-1.4a2.4 2.4 0 0 0 0-4.8z" strokeLinejoin="round" />
      <path d="M8 7.2v5.6" strokeDasharray="1.5 2" strokeLinecap="round" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 3.4 17 15.8H3z" strokeLinejoin="round" />
      <path d="M10 8v3.2M10 13.7v.1" strokeLinecap="round" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 5.2A2.2 2.2 0 0 1 6.2 3h7.6A2.2 2.2 0 0 1 16 5.2v5.6a2.2 2.2 0 0 1-2.2 2.2H7.1L4 16v-3.2V5.2Z" strokeLinejoin="round" />
      <path d="M7 7.2h6M7 10h3.5" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function ArrowUpRightIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UserAvatar({ user }: { user: SessionUser | null }) {
  const [failedImage, setFailedImage] = React.useState<string | null>(null);
  const label = user?.name || user?.email || "";
  const image = user?.image && failedImage !== user.image ? user.image : null;
  const initials =
    label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?";

  if (!user) {
    return (
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-track-mist">
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="10" cy="7" r="3" />
          <path d="M4.5 16.5c.5-3 2.7-4.9 5.5-4.9s5 1.9 5.5 4.9" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10 font-mono text-[0.68rem] font-medium text-track-mist">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- OAuth avatars come from arbitrary external hosts and render at 36px.
        <img
          key={image}
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

function navItemIsActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function getSectionLabel(pathname: string) {
  if (pathname.startsWith("/dashboard/users")) return "Users & roles";
  if (pathname.startsWith("/dashboard/stations")) return "Stations & routes";
  if (pathname.startsWith("/dashboard/trains")) return "Trains & schedules";
  if (pathname.startsWith("/dashboard/bookings")) return "All bookings";
  if (pathname.startsWith("/dashboard/exceptions")) return "Exceptions";
  if (pathname.startsWith("/dashboard/chat")) return "Assistant";
  return "Overview";
}

function subscribeToHydration() {
  return () => {};
}

function getClientHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return false;
}

function SidebarPanel({
  user,
  sessionReady,
  onNavigate,
  onSignOut,
}: {
  user: SessionUser | null;
  sessionReady: boolean;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const displayName = user?.name || user?.email || "Not signed in";
  const isAdmin = normalizeRole(user?.role) === "admin";
  const navGroups = sessionReady
    ? hasStaffRole(user?.role)
      ? staffNavGroups
          .map((group) => ({
            ...group,
            items: group.items.filter((item) => item.href !== "/dashboard/users" || isAdmin),
          }))
          .filter((group) => group.items.length > 0)
      : passengerNavGroups
    : [];

  return (
    <>
      <div className="border-b border-white/10 px-5 py-6 pr-14">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-3">
          <BrandMark className="h-10 w-10" />
          <span className="min-w-0">
            <span className="block truncate text-[1.02rem] font-semibold tracking-[-0.03em] text-timetable-white">
              Signal &amp; Schedule
            </span>
            <span className="mt-1 block font-mono text-[0.6rem] tracking-[0.12em] text-track-mist/55">
              Operations desk
            </span>
          </span>
        </Link>
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-3 py-6">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-7 last:mb-0">
            <p className="mb-2 px-3 font-mono text-[0.62rem] tracking-[0.12em] text-track-mist/45">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = navItemIsActive(pathname, item.href);
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={[
                        "relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors duration-200",
                        active
                          ? "bg-white/8 text-timetable-white"
                          : "text-track-mist/72 hover:bg-white/6 hover:text-timetable-white",
                      ].join(" ")}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          "absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#f2ce2e] transition-opacity duration-200",
                          active ? "opacity-100" : "opacity-0",
                        ].join(" ")}
                      />
                      <Icon />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        {!sessionReady ? (
          <div className="h-10" aria-hidden="true" />
        ) : (
          <div className="flex items-center gap-3">
            <UserAvatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-timetable-white">{displayName}</p>
              <p className="mt-0.5 font-mono text-[0.62rem] tracking-[0.08em] text-track-mist/55">
                {user ? roleLabel(user.role) : "No active session"}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-2 border-t border-white/10 pt-4">
          <Link
            href="/"
            onClick={onNavigate}
            className="inline-flex items-center justify-between rounded-sm px-2 py-1.5 text-xs text-track-mist/72 transition-colors hover:bg-white/6 hover:text-timetable-white"
          >
            Back to public site
            <ArrowUpRightIcon />
          </Link>
          {sessionReady ? (
            user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center rounded-sm px-2 py-1.5 text-left text-xs text-track-mist/72 transition-colors hover:bg-white/6 hover:text-timetable-white"
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={onNavigate}
                className="inline-flex items-center rounded-sm px-2 py-1.5 text-xs font-medium text-[#f2ce2e] transition-colors hover:bg-white/6"
              >
                Sign in to continue
              </Link>
            )
          ) : null}
        </div>
      </div>
    </>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const mounted = React.useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const user = session?.user ?? null;
  const displayName = user?.name || user?.email || "Not signed in";
  const sectionLabel = getSectionLabel(pathname);
  const sessionReady = mounted && !isPending;

  async function handleSignOut() {
    await authClient.signOut();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-svh bg-[#f4f6f3] text-foreground">
      <aside className="hidden w-[17.5rem] shrink-0 flex-col border-r border-white/10 bg-signal-navy text-timetable-white lg:flex">
        <SidebarPanel
          user={user}
          sessionReady={sessionReady}
          onSignOut={handleSignOut}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-track-mist bg-[#f4f6f3]/94 backdrop-blur-md">
          <div className="flex h-[4.25rem] items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open dashboard navigation"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-track-mist bg-white text-signal-navy transition-colors hover:bg-[#eef3f0] lg:hidden"
              >
                <MenuIcon />
              </button>
              <div className="min-w-0">
                <p className="font-mono text-[0.62rem] tracking-[0.1em] text-muted">Dashboard</p>
                <p className="truncate text-sm font-medium text-signal-navy">{sectionLabel}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="hidden items-center gap-1.5 text-sm text-muted transition-colors hover:text-signal-navy sm:inline-flex"
              >
                View public site
                <ArrowUpRightIcon />
              </Link>
              <span className="hidden h-6 w-px bg-track-mist sm:block" aria-hidden="true" />
              {!sessionReady ? (
                <div className="h-9 w-[9rem]" aria-hidden="true" />
              ) : (
                <div className="hidden items-center gap-2.5 sm:flex">
                  <UserAvatar user={user} />
                  <div className="max-w-[10rem] leading-tight">
                    <p className="truncate text-sm font-medium text-signal-navy">{displayName}</p>
                    <p className="font-mono text-[0.62rem] text-muted">
                      {user ? roleLabel(user.role) : "No active session"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
      </div>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-signal-navy/60 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="relative flex h-full w-[18.5rem] max-w-[86vw] flex-col border-r border-white/10 bg-signal-navy text-timetable-white shadow-[0_24px_60px_-24px_rgba(8,24,33,0.9)]"
          >
            <button
              type="button"
              aria-label="Close dashboard navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 text-timetable-white transition-colors hover:bg-white/8"
            >
              <CloseIcon />
            </button>
            <SidebarPanel
              user={user}
              sessionReady={sessionReady}
              onNavigate={() => setMobileOpen(false)}
              onSignOut={handleSignOut}
            />
          </aside>
        </div>
      ) : null}
    </div>
  );
}
