"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

type DatePickerProps = {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateValue(year: number, month: number, day: number) {
  const monthText = String(month + 1).padStart(2, "0");
  const dayText = String(day).padStart(2, "0");
  return `${year}-${monthText}-${dayText}`;
}

function readDateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatSelectedDate(value: string) {
  const date = readDateValue(value);

  if (!date) {
    return "Choose a date";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function DatePicker({ id, name, value, onChange, required }: DatePickerProps) {
  const selectedDate = readDateValue(value);
  const [open, setOpen] = React.useState(false);
  const [viewDate, setViewDate] = React.useState<Date>(() => readDateValue(value) ?? new Date());
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(viewDate);

  const days: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  function changeMonth(amount: number) {
    setViewDate(new Date(year, month + amount, 1));
  }

  function selectDay(day: number) {
    onChange(toDateValue(year, month, day));
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <input name={name} type="hidden" value={value} readOnly />

      <button
        id={id}
        type="button"
        onClick={() => {
          if (!open) {
            setViewDate(selectedDate ?? new Date());
          }
          setOpen((current) => !current);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-calendar`}
        data-required={required ? "true" : undefined}
        className="flex h-10 w-full items-center justify-between rounded-sm border border-track-mist bg-white px-3 text-left text-sm text-signal-navy outline-none transition-colors hover:border-signal-navy/50 focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15"
      >
        <span className={value ? "" : "text-[#4f636d]/60"}>{formatSelectedDate(value)}</span>
        <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[#4f636d]" />
      </button>

      {open ? (
        <div
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 top-[calc(100%+0.5rem)] z-20 w-[17.5rem] rounded-sm border border-track-mist bg-white p-3 shadow-[0_18px_40px_-16px_rgba(21,59,80,0.35)]"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-track-mist text-signal-navy transition-colors hover:bg-[#eef3f0]"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>

            <p className="font-mono text-xs font-medium text-signal-navy">{monthLabel}</p>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-track-mist text-signal-navy transition-colors hover:bg-[#eef3f0]"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {weekdays.map((weekday) => (
              <span
                key={weekday}
                className="py-1 text-center font-mono text-[0.62rem] text-[#4f636d]/70"
              >
                {weekday.slice(0, 1)}
              </span>
            ))}

            {days.map((day, index) => {
              if (day === null) {
                return <span key={`empty-${index}`} aria-hidden="true" />;
              }

              const dayValue = toDateValue(year, month, day);
              const isSelected = value === dayValue;

              return (
                <button
                  key={dayValue}
                  type="button"
                  onClick={() => selectDay(day)}
                  aria-pressed={isSelected}
                  className={[
                    "flex h-8 items-center justify-center rounded-sm text-xs transition-colors",
                    isSelected
                      ? "bg-signal-navy font-medium text-timetable-white"
                      : "text-signal-navy hover:bg-[#eef3f0]",
                  ].join(" ")}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
