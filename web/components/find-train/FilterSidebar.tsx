"use client";

import { X } from "lucide-react";

import { DEPARTURE_WINDOWS } from "@/lib/trip-utils";
import type { DepartureWindow } from "@/types/trip";

type FilterSidebarProps = {
  id: string;
  open: boolean;
  selectedWindows: DepartureWindow[];
  windowCounts: Record<DepartureWindow, number>;
  availableOnly: boolean;
  activeFilterCount: number;
  onToggleWindow: (window: DepartureWindow) => void;
  onToggleAvailable: () => void;
  onClearAll: () => void;
  onClose: () => void;
};

export function FilterSidebar({
  id,
  open,
  selectedWindows,
  windowCounts,
  availableOnly,
  activeFilterCount,
  onToggleWindow,
  onToggleAvailable,
  onClearAll,
  onClose,
}: FilterSidebarProps) {
  return (
    <aside
      id={id}
      className={open ? "block" : "hidden lg:block"}
      aria-label="Trip filters"
    >
      <div className="border border-track-mist bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-track-mist px-4 py-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold text-signal-navy">Filters</h2>
            {activeFilterCount > 0 ? (
              <span className="font-mono text-[0.64rem] text-[#61747B]">
                {activeFilterCount} active
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-track-mist text-signal-navy transition-colors hover:bg-[#F4F6F3] lg:hidden"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <fieldset className="mt-4 px-4 py-4">
          <legend className="  text-xs font-medium text-[#61747B]">Departure time</legend>
          <div className="mt-2 space-y-0.5">
            {DEPARTURE_WINDOWS.map((window) => {
              const checked = selectedWindows.includes(window.id);

              return (
                <label
                  key={window.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 transition-colors hover:bg-[#F4F6F3]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleWindow(window.id)}
                    className="h-4 w-4 shrink-0 rounded-sm border-track-mist accent-[#153B50]"
                  />
                  <span className="min-w-0 flex-1 text-sm text-signal-navy">{window.label}</span>
                  <span className="shrink-0 font-mono text-[0.62rem] text-[#61747B]">
                    {window.range}
                  </span>
                  <span className="w-5 shrink-0 text-right font-mono text-[0.66rem] text-[#61747B]">
                    {windowCounts[window.id]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="border-t border-track-mist px-4 py-4">
          <button
            type="button"
            role="switch"
            aria-checked={availableOnly}
            onClick={onToggleAvailable}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium text-signal-navy">
                Available seats only
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-[#61747B]">
                Hide services with no seats left
              </span>
            </span>
            <span
              aria-hidden="true"
              className={[
                "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                availableOnly ? "bg-[#287A67]" : "bg-track-mist",
              ].join(" ")}
            >
              <span
                className={[
                  "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                  availableOnly ? "translate-x-4" : "translate-x-0",
                ].join(" ")}
              />
            </span>
          </button>
        </div>

        <div className="border-t border-track-mist px-4 py-3">
          <button
            type="button"
            onClick={onClearAll}
            disabled={activeFilterCount === 0}
            className="text-sm font-medium text-signal-navy underline underline-offset-4 transition-colors hover:text-[#287A67] disabled:cursor-not-allowed disabled:text-[#61747B]/55 disabled:no-underline"
          >
            Clear all filters
          </button>
        </div>
      </div>
    </aside>
  );
}
