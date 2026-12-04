"use client";

import * as React from "react";
import { SiteNavbar } from "@/components/site-navbar";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Feedback = {
  kind: "error" | "info";
  text: string;
};

export default function SearchPage() {
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [date, setDate] = React.useState("");
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const origin = from.trim().toUpperCase();
    const destination = to.trim().toUpperCase();

    if (!origin || !destination || !date) {
      setFeedback({
        kind: "error",
        text: "Please enter a starting station, a destination, and a journey date.",
      });
      return;
    }

    if (origin === destination) {
      setFeedback({
        kind: "error",
        text: "Starting station and destination must be different.",
      });
      return;
    }

    setFeedback({
      kind: "info",
      text: `Search ready: ${origin} to ${destination} on ${date}. Train results will be added here later.`,
    });
  }

  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy">
      <SiteNavbar />

      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="font-mono text-[0.7rem] tracking-[0.12em] text-[#4f636d]">Find trains</p>
          <h1 className="mt-3 text-[#13384c] text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Search by route and date
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#4f636d]">
            Choose your starting station, your destination, and your journey date.
          </p>
        </div>

        <section
          aria-labelledby="search-heading"
          className="rounded-sm border border-track-mist bg-[#fbfcfa] p-5 shadow-[0_18px_50px_-30px_rgba(21,59,80,0.35)] sm:p-7"
        >
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-track-mist pb-4">
            <div>
              <h2 id="search-heading" className="text-lg font-semibold">
                Search trains
              </h2>
              <p className="mt-1 text-sm text-[#4f636d]">Fill in the three fields below.</p>
            </div>
            <span className="hidden rounded-sm border border-track-mist px-2 py-1 font-mono text-[0.65rem] tracking-[0.1em] text-[#4f636d] sm:inline">
              Public search
            </span>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-3 sm:items-start">
            <div className="grid gap-2">
              <Label htmlFor="from" className="text-signal-navy">
                From
              </Label>
              <Input
                id="from"
                name="from"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setFeedback(null);
                }}
                placeholder="DKA"
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="to" className="text-signal-navy">
                Destination
              </Label>
              <Input
                id="to"
                name="to"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setFeedback(null);
                }}
                placeholder="CTG"
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="date" className="text-signal-navy">
                Journey date
              </Label>
              <DatePicker
                id="date"
                name="date"
                value={date}
                onChange={(value) => {
                  setDate(value);
                  setFeedback(null);
                }}
                required
              />
            </div>

            <div className="sm:col-span-3">
              <Button type="submit" className="w-full sm:w-auto">
                Search trains
              </Button>
            </div>
          </form>

          {feedback ? (
            <p
              role="status"
              aria-live="polite"
              className={[
                "mt-5 rounded-sm border px-4 py-3 text-sm",
                feedback.kind === "error"
                  ? "border-stop-red/30 bg-stop-red/8 text-stop-red"
                  : "border-platform-green/30 bg-platform-green/8 text-signal-navy",
              ].join(" ")}
            >
              {feedback.text}
            </p>
          ) : null}
        </section>
      </main>
    </div>
  );
}
