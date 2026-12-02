import Link from "next/link";

import { USER_ROLES } from "@/lib/roles";

const modules = [
  {
    href: "/dashboard/users",
    label: "Users & roles",
    description: "Review accounts and change access between passenger, operator, and admin.",
    status: "Open now",
  },
  {
    href: "/dashboard/stations",
    label: "Stations & routes",
    description: "Maintain the ordered station catalogue used by trains and search.",
    status: "Planned",
  },
  {
    href: "/dashboard/trains",
    label: "Trains & schedules",
    description: "Create trains, set fixed fares, and generate dated trips.",
    status: "Planned",
  },
  {
    href: "/dashboard/bookings",
    label: "All bookings",
    description: "Review every booking read-only with optional trip filters.",
    status: "Planned",
  },
  {
    href: "/dashboard/exceptions",
    label: "Exceptions",
    description: "Inspect validated payments that could not be fulfilled.",
    status: "Planned",
  },
] as const;

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3.5 8h9M8.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <header className="max-w-2xl">
        <p className="font-mono text-[0.68rem] tracking-[0.12em] text-muted">Operations desk</p>
        <h1 className="mt-3 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
          Admin workspace
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          Manage access, keep the catalogue in order, and review booking activity. Modules
          will open here as each one is built.
        </p>
      </header>

      <section className="mt-8 border border-track-mist bg-white">
        <div className="flex flex-col gap-1 border-b border-track-mist px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-signal-navy">Admin modules</h2>
            <p className="mt-1 text-sm text-muted">Grouped by the approved admin use cases.</p>
          </div>
          <p className="font-mono text-[0.65rem] tracking-[0.08em] text-muted">5 modules</p>
        </div>

        <ul className="divide-y divide-track-mist">
          {modules.map((module) => {
            const open = module.status === "Open now";

            return (
              <li key={module.href}>
                <Link
                  href={module.href}
                  className="group flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-[#f7f9f7] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-signal-navy">{module.label}</span>
                      <span
                        className={[
                          "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[0.6rem]",
                          open
                            ? "border-platform-green/30 bg-platform-green/8 text-platform-green"
                            : "border-track-mist bg-[#f4f6f3] text-muted",
                        ].join(" ")}
                      >
                        {module.status}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-muted">
                      {module.description}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-signal-navy">
                    Open
                    <ArrowIcon />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-9 max-w-3xl">
        <h2 className="text-base font-semibold text-signal-navy">Role model</h2>
        <p className="mt-1 text-sm text-muted">
          Public sign-up always starts as a passenger. Staff roles are assigned from user
          management.
        </p>

        <dl className="mt-4 divide-y divide-track-mist border-y border-track-mist">
          {USER_ROLES.map((role) => (
            <div key={role.value} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="text-sm font-medium text-signal-navy">{role.label}</dt>
              <dd className="text-sm leading-6 text-muted">{role.summary}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
