"use client"

import { useSyncExternalStore } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"

const todayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
})

function subscribeToToday() {
  return () => {}
}

function getTodayLabel() {
  return todayFormatter.format(new Date())
}

function getServerTodayLabel() {
  return ""
}

const departures = [
  {
    train: "803",
    name: "Suborno Intercity Train",
    from: "BAR",
    to: "LAL",
    depart: "17:55",
    arrive: "20:55",
    status: "Soon departure",
    highlight: true,
  },
  {
    train: "805",
    name: "Shitalakshya Train",
    from: "NET",
    to: "BAN",
    depart: "19:20",
    arrive: "21:20",
    status: "On time",
    highlight: false,
  },
  {
    train: "804",
    name: "Sundarbans Comet Train",
    from: "CTG",
    to: "MYM",
    depart: "20:30",
    arrive: "22:30",
    status: "On time",
    highlight: false,
  },
]

function RouteDiagram() {
  return (
    <div className="border-b border-track-mist px-5 py-5 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-signal-navy">Route overview</p>
        <p className="font-mono text-[0.72rem] text-signal-navy/65">DHK — CTG corridor</p>
      </div>

      <svg
        viewBox="0 0 560 132"
        role="img"
        aria-label="Route diagram showing Dhaka, Comilla, Feni, and Chittagong stations"
        className="mt-5 h-auto w-full"
      >
        <line x1="52" y1="66" x2="508" y2="66" stroke="#DCE5E7" strokeWidth="3" />
        <line x1="52" y1="66" x2="344" y2="66" stroke="#153B50" strokeWidth="3" />
        <path
          d="M344 66L508 66"
          stroke="#F2CE2E"
          strokeWidth="3"
          strokeDasharray="8 8"
          strokeLinecap="round"
        />

        {[
          { x: 52, code: "DHK", name: "Dhaka", destination: false },
          { x: 204, code: "CML", name: "Comilla", destination: false },
          { x: 344, code: "FNI", name: "Feni", destination: false },
          { x: 508, code: "CTG", name: "Chittagong", destination: true },
        ].map((station) => (
          <g key={station.code}>
            <circle
              cx={station.x}
              cy="66"
              r={station.destination ? "10" : "7"}
              fill={station.destination ? "#F2CE2E" : "#F4F6F3"}
              stroke={station.destination ? "none" : "#153B50"}
              strokeWidth={station.destination ? "0" : "3"}
            />
            {station.destination ? <circle cx={station.x} cy="66" r="4" fill="#153B50" /> : null}
            <text
              x={station.x}
              y="38"
              textAnchor="middle"
              fill="#153B50"
              style={{ fontFamily: "var(--font-mono)", fontSize: "13px" }}
            >
              {station.code}
            </text>
            <text
              x={station.x}
              y="98"
              textAnchor="middle"
              fill="#4F636D"
              style={{ fontFamily: "var(--font-sans)", fontSize: "12px" }}
            >
              {station.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export function SiteHero() {
  const reduceMotion = useReducedMotion()
  const todayLabel = useSyncExternalStore(
    subscribeToToday,
    getTodayLabel,
    getServerTodayLabel,
  )

  const ease = [0.22, 1, 0.36, 1] as [number, number, number, number]

  const fadeUp = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease },
        }

  return (
    <section className="relative isolate overflow-hidden bg-signal-navy text-timetable-white">
      <div className="absolute inset-0">
        <Image
          src="/hero-railway.jpg"
          alt="Railway tracks leading toward a station platform at dusk"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,31,44,0.88)_0%,rgba(21,59,80,0.74)_38%,rgba(21,59,80,0.46)_68%,rgba(21,59,80,0.34)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,59,80,0.18)_0%,rgba(21,59,80,0.08)_35%,rgba(21,59,80,0.52)_100%)]" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(220,229,231,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(220,229,231,0.08)_1px,transparent_1px)] bg-[size:80px_80px]"
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.98fr)_minmax(0,1.02fr)] lg:items-end lg:gap-14 lg:px-8 lg:py-24 xl:py-28">
        <div className="max-w-2xl">
          <motion.p
            {...fadeUp(0)}
            className="inline-flex items-center gap-2 font-mono text-[0.72rem] tracking-[0.08em] text-track-mist/78"
          >
            
           
          </motion.p>

          <motion.h1
            {...fadeUp(0.08)}
            className="mt-5 max-w-[11ch] text-[clamp(2.8rem,7.4vw,6rem)] font-semibold leading-[0.92] tracking-[-0.055em] text-timetable-white"
          >
            Plan the journey. <span className="text-[#f2ce2e]">Book the seat.</span>
          </motion.h1>

          <motion.p
            {...fadeUp(0.16)}
            className="mt-6 max-w-xl text-base leading-7 text-track-mist/84 sm:text-[1.04rem]"
          >
            Explore fictional routes, compare departures, and reserve seats through a clear
            booking flow inspired by station timetables, route diagrams, and platform signage.
          </motion.p>

          <motion.div
            {...fadeUp(0.24)}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="/search"
              className="inline-flex items-center justify-center rounded-sm border border-[#f2ce2e] bg-[#f2ce2e] px-6 py-3 text-sm font-medium text-signal-navy transition-colors duration-200 hover:bg-[#e4bf22] hover:border-[#e4bf22]"
            >
              Find your train
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center rounded-sm border border-white/20 bg-white/4 px-6 py-3 text-sm font-medium text-timetable-white transition-colors duration-200 hover:bg-white/10 hover:border-white/30"
            >
              How it works
            </Link>
          </motion.div>

          <motion.dl
            {...fadeUp(0.32)}
            className="mt-10 grid grid-cols-2 gap-6  border-white/12 pt-6 sm:max-w-md"
          >
           
            
          </motion.dl>
        </div>

        <motion.div
          {...(reduceMotion
            ? {}
            : {
                initial: { opacity: 0, y: 28, scale: 0.985 },
                animate: { opacity: 1, y: 0, scale: 1 },
                transition: { duration: 0.75, delay: 0.2, ease },
              })}
          className="min-w-0"
        >
          <div className="overflow-hidden rounded-sm border border-track-mist bg-timetable-white/[0.97] shadow-[0_24px_80px_rgba(7,20,30,0.28)] backdrop-blur-sm">
            <div className="flex items-center justify-between gap-4 border-b border-track-mist px-5 py-4 sm:px-6">
              <div>
                <p className="text-sm font-medium text-signal-navy">Soon departure</p>
                <p className="mt-1 text-sm text-signal-navy/70">
                  Today&apos;s date · {todayLabel || "Loading..."}
                </p>
              </div>
              <p className="font-mono text-[0.72rem] text-signal-navy/70">
                {departures.length} trains
              </p>
            </div>

            <RouteDiagram />

            <div className="px-5 py-2 sm:px-6">
              <div className="hidden grid-cols-[4.5rem_minmax(0,1fr)_7rem_6rem] gap-4 border-b border-track-mist py-3 text-[0.72rem] text-signal-navy/65 sm:grid">
                <span>Train</span>
                <span>Route</span>
                <span>Depart</span>
                <span>Arrive</span>
              </div>

              {departures.map((departure, index) => (
                <div
                  key={departure.train}
                  className={[
                    "grid gap-3 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_7rem_6rem] sm:items-center sm:gap-4",
                    index !== departures.length - 1 ? "border-b border-track-mist" : "",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between sm:block">
                    <p className="font-mono text-sm text-signal-navy">{departure.train}</p>
                    <p
                      className={[
                        "text-xs sm:hidden",
                        departure.highlight ? "text-[#9a7600]" : "text-signal-navy/65",
                      ].join(" ")}
                    >
                      {departure.status}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {departure.highlight ? (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[#f2ce2e]"
                          aria-hidden="true"
                        />
                      ) : null}
                      <p className="truncate text-sm font-medium text-signal-navy">
                        {departure.name}
                      </p>
                    </div>
                    <p className="mt-1 font-mono text-[0.72rem] text-signal-navy/65">
                      {departure.from} to {departure.to}
                      <span className="hidden sm:inline"> / {departure.status}</span>
                    </p>
                  </div>

                  <p className="font-mono text-sm text-signal-navy">
                    <span className="mr-2 font-sans text-xs text-signal-navy/65 sm:hidden">Depart</span>
                    {departure.depart}
                  </p>
                  <p className="font-mono text-sm text-signal-navy">
                    <span className="mr-2 font-sans text-xs text-signal-navy/65 sm:hidden">Arrive</span>
                    {departure.arrive}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
