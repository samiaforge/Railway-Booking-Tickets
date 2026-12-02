"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { BrandMark } from "@/components/brand-mark";
import { authClient } from "@/lib/auth-client";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Find trains" },
  { href: "/bookings", label: "My bookings" },
  { href: "/about", label: "About" },
];

function AvatarPlaceholder() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-full w-full text-track-mist/70">
      <rect width="32" height="32" fill="#2A556B" />
      <circle cx="16" cy="12.5" r="4.5" fill="currentColor" />
      <path d="M6 29c0-5.2 4.5-9 10-9s10 3.8 10 9" fill="currentColor" />
    </svg>
  );
}

function UserAvatar({
  name,
  image,
  onImageError,
}: {
  name: string;
  image: string | null;
  onImageError: () => void;
}) {
  return (
    <span className="relative inline-flex h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/20 bg-[#2A556B]">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- OAuth avatars come from arbitrary external hosts and render at 32px.
        <img
          key={image}
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={onImageError}
        />
      ) : (
        <AvatarPlaceholder />
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={[
        "h-4 w-4 shrink-0 text-track-mist/70 transition-transform duration-200",
        open ? "rotate-180" : "rotate-0",
      ].join(" ")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path d="M5 7.5 10 12.5 15 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <rect x="3" y="3" width="6" height="6" rx="1.5" />
      <rect x="11" y="3" width="6" height="6" rx="1.5" />
      <rect x="3" y="11" width="6" height="6" rx="1.5" />
      <rect x="11" y="11" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="10" cy="7" r="3.1" />
      <path d="M4.2 17c0-3.2 2.6-5.8 5.8-5.8s5.8 2.6 5.8 5.8" strokeLinecap="round" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" strokeLinecap="round" />
      <path d="M12.5 7 16 10l-3.5 3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 10H8" strokeLinecap="round" />
    </svg>
  );
}

const menuItemClass =
  "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium text-track-mist/85 transition-colors duration-200 hover:bg-white/8 hover:text-timetable-white";

export function SiteNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [open, setOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [failedAvatar, setFailedAvatar] = React.useState<string | null>(null);
  const userMenuRef = React.useRef<HTMLDivElement | null>(null);

  const user = session?.user;
  const userLabel = user?.name || user?.email || "Account";
  const userEmail = user?.email;
  const avatarUrl = user?.image && failedAvatar !== user.image ? user.image : null;

  function closeMenu() {
    setOpen(false);
    setUserMenuOpen(false);
  }

  React.useEffect(() => {
    if (!userMenuOpen) {
      return;
    }

    function onPointerDown(event: PointerEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen]);

  async function handleSignOut() {
    await authClient.signOut();
    closeMenu();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-signal-navy/95 text-timetable-white backdrop-blur-md">
      <div className="mx-auto flex h-[4.75rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
        <Link href="/" onClick={closeMenu} className="group flex items-center gap-3 rounded-sm">
          <BrandMark />
          <div className="leading-none">
            <p className="text-[1.08rem] font-semibold tracking-[-0.03em] text-timetable-white">
              Signal &amp; Schedule
            </p>
            <p className="mt-1 font-mono text-[0.62rem] tracking-[0.08em] text-track-mist/72">
              Rail booking platform
            </p>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "group relative rounded-sm px-3 py-2 text-sm font-medium transition-colors duration-200",
                  active
                    ? "text-timetable-white"
                    : "text-track-mist/78 hover:bg-white/6 hover:text-timetable-white",
                ].join(" ")}
              >
                {link.label}
                <span
                  className={[
                    "absolute inset-x-3 bottom-0 h-px bg-[#f2ce2e] transition-opacity duration-200",
                    active ? "opacity-100" : "opacity-0 group-hover:opacity-60",
                  ].join(" ")}
                />
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isPending ? (
            <div className="h-9 w-[160px]" aria-hidden="true" />
          ) : user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2.5 rounded-sm border border-white/10 py-1.5 pl-1.5 pr-2.5 text-sm font-medium text-timetable-white transition-colors duration-200 hover:bg-white/8"
              >
                <UserAvatar
                  name={userLabel}
                  image={avatarUrl}
                  onImageError={() => {
                    if (user.image) {
                      setFailedAvatar(user.image);
                    }
                  }}
                />
                <span className="max-w-[140px] truncate">{userLabel}</span>
                <ChevronDown open={userMenuOpen} />
              </button>

              {userMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 top-[calc(100%+0.55rem)] w-60 rounded-sm border border-white/10 bg-[#13384c] p-1.5 shadow-[0_18px_40px_-16px_rgba(8,24,33,0.85)]"
                >
                  <div className="border-b border-white/10 px-3 pb-3 pt-2">
                    <p className="truncate text-sm font-medium text-timetable-white">{userLabel}</p>
                    {userEmail ? (
                      <p className="mt-0.5 truncate text-xs text-track-mist/65">{userEmail}</p>
                    ) : null}
                  </div>

                  <div className="py-1.5">
                    <Link href="/dashboard" role="menuitem" onClick={closeMenu} className={menuItemClass}>
                      <DashboardIcon />
                      Dashboard
                    </Link>
                    <Link href="/profile" role="menuitem" onClick={closeMenu} className={menuItemClass}>
                      <ProfileIcon />
                      Profile
                    </Link>
                  </div>

                  <div className="border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className={`${menuItemClass} hover:bg-stop-red/12 hover:text-[#f3b4ae]`}
                    >
                      <SignOutIcon />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-sm px-3 py-2 text-sm font-medium text-track-mist/82 transition-colors duration-200 hover:bg-white/6 hover:text-timetable-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-sm border border-[#f2ce2e] bg-[#f2ce2e] px-4 py-2 text-sm font-medium text-signal-navy transition-colors duration-200 hover:bg-[#e4bf22] hover:border-[#e4bf22]"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 text-timetable-white transition-colors hover:bg-white/8 md:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            {open ? (
              <path d="M6 6l12 12M18 6l-12 12" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      <div
        id="mobile-nav"
        className={[
          "border-t border-white/10 bg-[#13384c] md:hidden",
          open ? "block" : "hidden",
        ].join(" ")}
      >
        <nav aria-label="Mobile" className="mx-auto flex max-w-7xl flex-col px-5 py-4 sm:px-6">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                aria-current={active ? "page" : undefined}
                className={[
                  "flex items-center justify-between border-b border-white/10 py-3 text-sm font-medium transition-colors",
                  active ? "text-timetable-white" : "text-track-mist/78 hover:text-timetable-white",
                ].join(" ")}
              >
                <span>{link.label}</span>
                {active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f2ce2e]" aria-hidden="true" />
                ) : null}
              </Link>
            );
          })}
          <div className="mt-4 grid gap-3">
            {isPending ? null : user ? (
              <>
                <div className="flex items-center gap-3 border border-white/10 px-4 py-3">
                  <UserAvatar
                    name={userLabel}
                    image={avatarUrl}
                    onImageError={() => {
                      if (user.image) {
                        setFailedAvatar(user.image);
                      }
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-timetable-white">{userLabel}</p>
                    {userEmail ? (
                      <p className="truncate text-xs text-track-mist/65">{userEmail}</p>
                    ) : null}
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  onClick={closeMenu}
                  className="flex items-center gap-3 rounded-sm border border-white/10 px-4 py-2.5 text-sm font-medium text-track-mist/85 transition-colors hover:bg-white/8 hover:text-timetable-white"
                >
                  <DashboardIcon />
                  Dashboard
                </Link>
                <Link
                  href="/profile"
                  onClick={closeMenu}
                  className="flex items-center gap-3 rounded-sm border border-white/10 px-4 py-2.5 text-sm font-medium text-track-mist/85 transition-colors hover:bg-white/8 hover:text-timetable-white"
                >
                  <ProfileIcon />
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center justify-center rounded-sm border border-white/15 px-4 py-2.5 text-sm font-medium text-timetable-white transition-colors hover:bg-white/8"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center rounded-sm border border-white/15 px-4 py-2.5 text-sm font-medium text-timetable-white transition-colors hover:bg-white/8"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="inline-flex items-center justify-center rounded-sm border border-[#f2ce2e] bg-[#f2ce2e] px-4 py-2.5 text-sm font-medium text-signal-navy transition-colors hover:bg-[#e4bf22]"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
