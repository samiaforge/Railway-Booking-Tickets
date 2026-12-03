
"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus, ArrowRight } from "lucide-react";

const faqItems = [
  {
    question: "Is my seat guaranteed once I pay?",
    answer:
      "Your selected seats are temporarily held during the payment process. Your booking is confirmed only after the payment is successfully verified by our server. If payment fails or the reservation expires, those seats become available again.",
  },
  {
    question: "What is a PNR?",
    answer:
      "PNR stands for Passenger Name Record. It is a unique booking reference generated for a confirmed booking. You can use it to identify and view your booking details in the My Bookings section.",
  },
  {
    question: "Which payment methods are supported?",
    answer:
      "This fictional railway booking demo uses SSLCommerz Sandbox for payment testing. No real money is charged, and no actual railway ticket is issued.",
  },
  {
    question: "How many seats can I book at once?",
    answer:
      "Each trip has a maximum capacity of 100 seats. You can select multiple available seats, subject to the remaining availability for your chosen trip.",
  },
  {
    question: "Can I pick my coach and seat number?",
    answer:
      "You can view the seat layout and select from the available seat numbers before proceeding to payment. Your selected seats are included in your booking.",
  },
  {
    question: "How can I get real-time help?",
    answer:
      "You can visit the Contact Us or Help Centre section for assistance with using the booking platform. This is a fictional demo, so live customer support is not provided.",
  },
];

export default function FAQ() {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setActiveIndex((currentIndex) =>
      currentIndex === index ? null : index
    );
  };

  return (
    <section className="-mb-14 bg-[#F4F6F3] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">

        {/* Left: Section introduction */}
        <div className="max-w-md">
          <span className="font-mono text-xs font-medium tracking-wider text-[#275d7b]">
            HELP CENTRE
          </span>

          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#154864] sm:text-4xl">
            Frequently asked questions
          </h2>

          <p className="mt-4 text-sm leading-7 text-[#61747B] sm:text-base">
            Can not find an answer? Your booking details and PNR
            are always available in My Bookings.
          </p>

          <Link
            href="/bookings"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1f5979] transition-colors hover:text-[#0c212c]"
          >
            Go to My Bookings
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Right: FAQ accordion */}
        <div className="w-full">
          {faqItems.map((item, index) => {
            const isOpen = activeIndex === index;

            return (
              <div
                key={item.question}
                className="border-b border-[#DCE5E7]"
              >
                <button
                  type="button"
                  onClick={() => toggleFAQ(index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                  className="flex w-full items-center justify-between gap-5 py-5 text-left"
                >
                  <span className="text-sm font-semibold leading-6 text-[#153B50] sm:text-base">
                    {item.question}
                  </span>

                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DCE5E7] text-[#153B50] transition-all duration-200 hover:border-[#E6A23C] hover:bg-[#E6A23C]">
                    {isOpen ? (
                      <Minus size={17} strokeWidth={1.8} />
                    ) : (
                      <Plus size={17} strokeWidth={1.8} />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={`faq-answer-${index}`}
                    className="pb-5 pr-10 text-sm leading-7 text-[#61747B]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
