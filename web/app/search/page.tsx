"use client";

import * as React from "react";

import { FilterSidebar } from "@/components/find-train/FilterSidebar";
import { ResultsToolbar } from "@/components/find-train/ResultsToolbar";
import {
  type SearchValues,
  SearchForm,
} from "@/components/find-train/SearchForm";
import { TrainCard } from "@/components/find-train/TrainCard";
import { SiteNavbar } from "@/components/site-navbar";
import { getUpcomingTrips } from "@/lib/api/trips";
import { getDepartureWindow, sortTrips } from "@/lib/trip-utils";
import type { DepartureWindow, Trip, TripSort } from "@/types/trip";

const EMPTY_SEARCH: SearchValues = { origin: "", destination: "", date: "" };
const EMPTY_WINDOW_COUNTS: Record<DepartureWindow, number> = {
  early: 0,
  morning: 0,
  afternoon: 0,
  night: 0,
};

function LoadingCards() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="animate-pulse border border-track-mist bg-white">
          <div className="border-b border-track-mist px-5 pb-3 pt-4">
            <div className="h-3 w-20 bg-track-mist" />
            <div className="mt-2 h-4 w-48 bg-track-mist" />
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-4 sm:grid-cols-3">
            <div className="h-8 w-20 bg-track-mist" />
            <div className="hidden h-4 bg-track-mist sm:block" />
            <div className="h-8 w-20 justify-self-end bg-track-mist" />
          </div>
          <div className="flex items-center justify-between border-t border-track-mist px-5 py-4">
            <div className="h-6 w-40 bg-track-mist" />
            <div className="h-10 w-28 bg-track-mist" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SearchPage() {
  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = React.useState<Date | null>(null);

  const [draft, setDraft] = React.useState<SearchValues>(EMPTY_SEARCH);
  const [query, setQuery] = React.useState<SearchValues>(EMPTY_SEARCH);
  const [validationMessage, setValidationMessage] = React.useState<string | null>(
    null,
  );

  const [selectedWindows, setSelectedWindows] = React.useState<DepartureWindow[]>(
    [],
  );
  const [availableOnly, setAvailableOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<TripSort>("departure");
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const applyTrips = React.useCallback((upcomingTrips: Trip[]) => {
    setTrips(upcomingTrips);
    setUpdatedAt(new Date());
    setLoading(false);
  }, []);

  const applyLoadError = React.useCallback((loadError: unknown) => {
    setTrips([]);
    setUpdatedAt(null);
    setError(
      loadError instanceof Error
        ? loadError.message
        : "Trips could not be loaded.",
    );
    setLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;

    getUpcomingTrips().then(
      (upcomingTrips) => {
        if (active) {
          applyTrips(upcomingTrips);
        }
      },
      (loadError: unknown) => {
        if (active) {
          applyLoadError(loadError);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [applyTrips, applyLoadError]);

  const stations = React.useMemo(() => {
    const byName = new Map<string, Trip["origin"]>();

    for (const trip of trips) {
      for (const station of [trip.origin, trip.destination]) {
        if (!byName.has(station.name)) {
          byName.set(station.name, station);
        }
      }
    }

    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [trips]);

  const searchedTrips = React.useMemo(() => {
    return trips.filter((trip) => {
      if (query.origin && trip.origin.name !== query.origin) {
        return false;
      }

      if (query.destination && trip.destination.name !== query.destination) {
        return false;
      }

      if (query.date && trip.journeyDate !== query.date) {
        return false;
      }

      return true;
    });
  }, [trips, query]);

  const windowCounts = React.useMemo(() => {
    const counts = { ...EMPTY_WINDOW_COUNTS };

    for (const trip of searchedTrips) {
      counts[getDepartureWindow(trip.departureTime)] += 1;
    }

    return counts;
  }, [searchedTrips]);

  const visibleTrips = React.useMemo(() => {
    const filtered = searchedTrips.filter((trip) => {
      if (
        selectedWindows.length > 0 &&
        !selectedWindows.includes(getDepartureWindow(trip.departureTime))
      ) {
        return false;
      }

      if (availableOnly && trip.availableSeats <= 0) {
        return false;
      }

      return true;
    });

    return sortTrips(filtered, sortBy);
  }, [searchedTrips, selectedWindows, availableOnly, sortBy]);

  const activeFilterCount =
    selectedWindows.length + (availableOnly ? 1 : 0);

  function handleSearchSubmit() {
    if (
      draft.origin &&
      draft.destination &&
      draft.origin === draft.destination
    ) {
      setValidationMessage("Choose two different stations.");
      return;
    }

    setValidationMessage(null);
    setQuery(draft);
    setFiltersOpen(false);
  }

  function resetSearch() {
    setDraft(EMPTY_SEARCH);
    setQuery(EMPTY_SEARCH);
    setValidationMessage(null);
  }

  function toggleWindow(window: DepartureWindow) {
    setSelectedWindows((current) =>
      current.includes(window)
        ? current.filter((value) => value !== window)
        : [...current, window],
    );
  }

  function clearFilters() {
    setSelectedWindows([]);
    setAvailableOnly(false);
  }

  function resetEverything() {
    resetSearch();
    clearFilters();
    setSortBy("departure");
  }

  return (
    <div className="min-h-svh bg-[#F4F6F3] text-signal-navy">
      <SiteNavbar />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:px-8 lg:py-12">
        <header className="max-w-2xl">
          <p className="font-mono text-[0.7rem] tracking-[0.12em] text-[#61747B]">
            Find trains
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-signal-navy sm:text-4xl">
            Search the timetable
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#61747B]">
            Browse upcoming services across the demo network, then narrow them by route,
            date, and departure time.
          </p>
        </header>

        <div className="mt-7">
          <SearchForm
            stations={stations}
            values={draft}
            validationMessage={validationMessage}
            onChange={(values) => {
              setDraft(values);
              setValidationMessage(null);
            }}
            onSubmit={handleSearchSubmit}
            onReset={resetSearch}
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
          <FilterSidebar
            id="trip-filters"
            open={filtersOpen}
            selectedWindows={selectedWindows}
            windowCounts={windowCounts}
            availableOnly={availableOnly}
            activeFilterCount={activeFilterCount}
            onToggleWindow={toggleWindow}
            onToggleAvailable={() => setAvailableOnly((current) => !current)}
            onClearAll={clearFilters}
            onClose={() => setFiltersOpen(false)}
          />

          <section aria-label="Train results" className="min-w-0">
            <ResultsToolbar
              count={visibleTrips.length}
              updatedAt={updatedAt}
              sortBy={sortBy}
              filtersOpen={filtersOpen}
              activeFilterCount={activeFilterCount}
              onSortChange={setSortBy}
              onToggleFilters={() => setFiltersOpen((current) => !current)}
            />

            <div className="mt-4" aria-busy={loading}>
              {loading ? (
                <LoadingCards />
              ) : error ? (
                <div
                  role="alert"
                  className="border border-stop-red/30 bg-stop-red/5 px-6 py-10 text-center"
                >
                  <p className="text-sm font-medium text-stop-red">
                    Trips could not be loaded.
                  </p>
                  <p className="mt-1 text-sm text-[#61747B]">{error}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setError(null);
                      getUpcomingTrips().then(applyTrips, applyLoadError);
                    }}
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-sm border border-signal-navy bg-signal-navy px-5 text-sm font-medium text-timetable-white transition-colors hover:bg-[#1d4f67]"
                  >
                    Try again
                  </button>
                </div>
              ) : visibleTrips.length === 0 ? (
                <div className="border border-dashed border-track-mist bg-white px-6 py-12 text-center">
                  <p className="text-sm font-medium text-signal-navy">
                    No trips match this search.
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[#61747B]">
                    Try a different route or journey date, or widen the departure window.
                  </p>
                  <button
                    type="button"
                    onClick={resetEverything}
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-sm border border-track-mist bg-white px-5 text-sm font-medium text-signal-navy transition-colors hover:bg-[#F4F6F3]"
                  >
                    Reset search and filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleTrips.map((trip) => (
                    <TrainCard key={trip.tripId} trip={trip} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
