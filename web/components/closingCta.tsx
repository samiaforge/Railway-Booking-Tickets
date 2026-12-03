
"use client";

import Image from "next/image";
import Link from "next/link";

export default function ClosingCTA() {


  return (
    <section className="bg-[#F4F6F3] px-5 py-18 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">

        {/* Main composition */}
        <div className="relative flex flex-col items-center lg:min-h-[460px] lg:flex-row">

          {/* Railway image */}
          <div className="relative h-[300px] w-full overflow-hidden rounded-xl bg-[#153B50] sm:h-[380px] lg:ml-auto lg:h-[420px] lg:w-[68%]">

          
              <Image
                src="/train.jpeg"
                alt="Train waiting at a railway station"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 68vw"
              />
            ) 
            

            {/* Image overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#153B50]/30 to-transparent" />
          </div>

          {/* Information card */}
          <div className="relative z-10 -mt-12 w-full rounded-xl border border-[#DCE5E7] bg-white p-7 shadow-xl shadow-[#153B50]/10 sm:p-9 lg:absolute lg:left-0 lg:mt-0 lg:w-[43%] lg:p-10">

            {/* Small label */}
            <div className="mb-5 flex items-center gap-2">
              <span className="h-[2px] w-7 bg-[#E6A23C]" />
              <span className="font-mono text-xs tracking-wider text-[#287A67]">
                YOUR NEXT JOURNEY
              </span>
            </div>

            {/* Heading */}
            <h2 className="text-3xl font-bold leading-[1.15] tracking-tight text-[#153B50] sm:text-4xl">
              Skip the queue at the counter.
            </h2>

            {/* Description */}
            <p className="mt-4 max-w-md text-sm leading-7 text-[#61747B] sm:text-base">
              Explore available trains, choose your preferred seats,
              and complete your booking online through a simple
              and convenient experience.
            </p>

            {/* CTA */}
            <div className="mt-7">
              <Link
                href="/trains"
                className="inline-flex items-center gap-3 rounded-md bg-[#E6A23C] px-6 py-3.5 text-sm font-semibold text-[#153B50] transition-all duration-200 hover:bg-[#D9952D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#153B50]"
              >
                Search trains

                <span aria-hidden="true" className="text-lg">
                  →
                </span>
              </Link>
            </div>

            {/* Bottom information */}
            <div className="mt-7 border-t border-[#DCE5E7] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#153B50]">
                  Plan your journey with ease
                </span>

                <span className="font-mono text-xs text-[#61747B]">
                  100 SEATS / TRIP
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
