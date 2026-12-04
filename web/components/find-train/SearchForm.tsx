"use client";

import { ChevronDown } from "lucide-react";

import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import type { TripStation } from "@/types/trip";

export type SearchValues = {
  origin: string;
  destination: string;
  date: string;
};

type SearchFormProps = {
  stations: TripStation[];
  values: SearchValues;
  validationMessage: string | null;
  onChange: (values: SearchValues) => void;
  onSubmit: () => void;
  onReset: () => void;
};

const selectClassName =
  "h-10 w-full appearance-none rounded-sm border border-track-mist bg-white pl-3 pr-9 text-sm text-signal-navy outline-none transition-colors focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15";

export function SearchForm({
  stations,
  values,
  validationMessage,
  onChange,
  onSubmit,
  onReset,
}: SearchFormProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="border rounded-xl border-track-mist bg-[#13384c] "
    >
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] xl:items-end">
        <div className="grid gap-2 ">
          <Label htmlFor="search-origin " className="text-white">From station</Label>
          <div className="relative">
            <select
              id="search-origin"
              className={selectClassName}
              value={values.origin}
              onChange={(event) => onChange({ ...values, origin: event.target.value })}
            >
              <option value="">Any station</option>
              {stations.map((station) => (
                <option key={station.name} value={station.name}>
                  {station.name} ({station.code})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f8d98]"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="search-destination" className="text-white">To station</Label>
          <div className="relative">
            <select
              id="search-destination"
              className={selectClassName}
              value={values.destination}
              onChange={(event) => onChange({ ...values, destination: event.target.value })}
            >
              <option value="">Any station</option>
              {stations.map((station) => (
                <option key={station.name} value={station.name}>
                  {station.name} ({station.code})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61747B]"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="search-date" className="text-white">Journey date</Label>
          <DatePicker
            id="search-date"
            name="date"
            value={values.date}
            onChange={(date) => onChange({ ...values, date })}
          />
        </div>

        <div className="flex items-center gap-3 sm:col-span-2 xl:col-span-1">
          <button
            type="submit"
            className="inline-flex h-10 flex-1 items-center justify-center rounded-sm border border-[#F2CE2E] bg-[#F2CE2E] px-5 text-sm font-medium text-signal-navy transition-colors hover:border-[#f1ab42] hover:bg-[#f1b862] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-navy/25 xl:flex-none"
          >
            Search trips
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-10 shrink-0 px-2 text-sm text-[#ffffff] underline underline-offset-4 transition-colors hover:text-signal-navy"
          >
            Reset
          </button>
        </div>
      </div>

      {validationMessage ? (
        <p
          role="alert"
          className="mx-4 mb-4 rounded-sm border border-stop-red/30 bg-stop-red/6 px-3 py-2 text-sm text-stop-red sm:mx-5 sm:mb-5"
        >
          {validationMessage}
        </p>
      ) : null}

      <p className="border-t border-track-mist px-4 py-3 text-xs text-[#61747B] sm:px-5">
        Leave a field open to see every upcoming service. Filters below narrow the list further.
      </p>
    </form>
  );
}
