import * as React from "react";

import { cn } from "@/lib/utils";

const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, index) => {
  const hours = Math.floor(index / 4);
  const minutes = (index % 4) * 15;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
});

type TimeSelectProps = Omit<React.ComponentProps<"select">, "onChange" | "value"> & {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
};

export function TimeSelect({ value, onChange, className, ...props }: TimeSelectProps) {
  const options =
    value && !TIME_OPTIONS.includes(value)
      ? [...TIME_OPTIONS, value].sort((left, right) => left.localeCompare(right))
      : TIME_OPTIONS;

  return (
    <select
      value={value}
      onChange={onChange}
      className={cn(
        "flex h-10 w-full rounded-sm border border-track-mist bg-white px-3 py-2 text-sm text-signal-navy outline-none transition-colors focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    >
      <option value="">Select a time</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
