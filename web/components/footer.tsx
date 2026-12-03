"use client"

import Image from "next/image";

import Link from "next/link";
import { Copyright } from "lucide-react";


const footerGroups = [
  {
    title: "Travel",
    links: [
      { label: "Find trains", href: "/trains" },
      { label: "My bookings", href: "/bookings" },
      { label: "Create an account", href: "/sign-up" },
    ],
  },
  {
    title: "Popular routes",
    links: [
      { label: "Dhaka → Chattogram", href: "/trains?from=Dhaka&to=Chattogram" },
      { label: "Dhaka → Sylhet", href: "/trains?from=Dhaka&to=Sylhet" },
      { label: "Dhaka → Rajshahi", href: "/trains?from=Dhaka&to=Rajshahi" },
      { label: "Dhaka → Khulna", href: "/trains?from=Dhaka&to=Khulna" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "Payment information", href: "/payments" },
      { label: "Booking guide", href: "/booking-guide" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#F4F6F3] text-[#153B50]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">

        {/* Brand and newsletter */}
        <div className="grid gap-10 border-b border-[#DCE5E7] py-12 md:grid-cols-2 md:items-center">

          {/* Brand */}
          <div className="max-w-md">
            <Link href="/" className="inline-flex items-center gap-2">
              <Image
  src="/logo.png"
  alt="Signal & Schedule logo"
  width={80}
  height={80}
  className="h-20 w-20 object-contain"
/>

              <span>
                <span className="block text-lg font-bold tracking-tight">
                  Signal & Schedule
                </span>
                <span className="block font-mono text-xs tracking-wider text-[#61747B]">
                  Rail booking platform
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-6 text-[#61747B]">
              Explore fictional railway routes, compare train schedules,
              and reserve your seats through a simple booking experience.
            </p>
          </div>

          {/* Newsletter */}
          <div className="md:justify-self-end md:w-full md:max-w-md">
            <h3 className="text-base font-semibold">
              Journey updates
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#61747B]">
              Stay informed about new routes and platform updates.
            </p>

            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                placeholder="Your email address"
                aria-label="Your email address"
                className="min-w-0 flex-1 rounded-md border border-[#DCE5E7] bg-white px-4 py-3 text-sm text-[#153B50] outline-none transition focus:border-[#E6A23C] focus:ring-2 focus:ring-[#E6A23C]/20"
              />

              <button
                type="submit"
                className="rounded-md bg-[#153B50] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#20536B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6A23C]"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        {/* Footer navigation */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-[#DCE5E7] py-12 sm:grid-cols-3 lg:grid-cols-5">

          {footerGroups.map((group) => (
            <div key={group.title}>
              <h4 className="mb-5 text-sm font-semibold">
                {group.title}
              </h4>

              <ul className="space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-[#61747B] transition-colors hover:text-[#153B50] hover:underline hover:decoration-[#E6A23C] hover:underline-offset-4"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        </div>

        {/* Payment information */}
        <div className="flex flex-col gap-4 border-b border-[#DCE5E7] py-6 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-[#61747B]">
              Payment demo
            </span>

            <span className="rounded border border-[#DCE5E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#153B50]">
              SSLCommerz Sandbox
            </span>

            <span className="font-mono text-xs text-[#61747B]">
              BDT
            </span>
          </div>

          <p className="text-xs text-[#61747B]">
            Fictional payment environment. No real transactions.
          </p>
        </div>

      </div>

      {/* Bottom bar */}
      <div className="bg-[#DCE5E7]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-[#526A74] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p className="flex items-center gap-1">
  <Copyright size={14} strokeWidth={1.8} />
  {new Date().getFullYear()} Signal & Schedule. All rights reserved.
</p>

          <p>
            Independent railway booking.
          </p>
        </div>
      </div>
    </footer>
  );
}
