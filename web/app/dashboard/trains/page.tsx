"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, Pencil, Plus, RefreshCw, TrainFront, Trash2 } from "lucide-react";

import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { deleteTrain, getTrains, type Train } from "@/lib/trains-api";
import { StaffAccessGate } from "@/components/dashboard/staff-access-gate";

function formatBdt(amountMinor: number) {
  return `BDT ${(amountMinor / 100).toFixed(2)}`;
}

function formatSeatsLeft(count: number) {
  if (count === 0) {
    return "No seats left";
  }

  return `${count} seat${count === 1 ? "" : "s"} left`;
}

function getTrainCountLabel(count: number, isLoading: boolean, hasError: boolean) {
  if (isLoading) {
    return "Loading trains...";
  }

  if (hasError) {
    return "Trains unavailable";
  }

  return `${count} train${count === 1 ? "" : "s"} found`;
}

function DashboardTrainsPageContent() {
  const [trains, setTrains] = React.useState<Train[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [noticeMessage, setNoticeMessage] = React.useState("");
  const [deletingId, setDeletingId] = React.useState("");

  async function loadTrains() {
    setIsLoading(true);
    setErrorMessage("");
    setNoticeMessage("");

    try {
      const data = await getTrains();
      setTrains(data);
    } catch (error) {
      setTrains([]);
      setErrorMessage(error instanceof Error ? error.message : "Could not load trains.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(train: Train) {
    const confirmed = window.confirm(`Delete ${train.name} (#${train.number})?`);

    if (!confirmed) {
      return;
    }

    setDeletingId(train._id);
    setErrorMessage("");
    setNoticeMessage("");

    try {
      await deleteTrain(train._id);
      await loadTrains();
      setNoticeMessage(`${train.name} was deleted.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not delete the train.");
    } finally {
      setDeletingId("");
    }
  }

  React.useEffect(() => {
    async function loadInitialTrains() {
      try {
        const data = await getTrains();
        setTrains(data);
      } catch (error) {
        setTrains([]);
        setErrorMessage(error instanceof Error ? error.message : "Could not load trains.");
      } finally {
        setIsLoading(false);
      }
    }

    void loadInitialTrains();
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-col gap-4 border-b border-track-mist pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#f2ce2e] text-signal-navy">
            <TrainFront className="h-5 w-5" />
          </span>
          <div>
            
            <h1 className="-mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
              Train management
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
              View, update, and delete trains. Operators see only the trains they created; admins
              see all. Seats left is counted from available seats on scheduled trips.
            </p>
          </div>
        </div>

        <Link href="/dashboard/trains/new" className={buttonClasses()}>
          <Plus className="h-4 w-4" />
          New train
        </Link>
      </header>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {getTrainCountLabel(trains.length, isLoading, Boolean(errorMessage))}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={loadTrains}
          disabled={isLoading || Boolean(deletingId)}
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {noticeMessage ? (
        <Card className="mt-5 border-[#7fa58f]/40 bg-[#f2f7f3]">
          <CardContent>
            <p className="text-sm font-medium text-signal-navy">{noticeMessage}</p>
          </CardContent>
        </Card>
      ) : null}

      {errorMessage ? (
        <Card className="mt-5 border-stop-red/40 bg-[#fdf3f2]">
          <CardContent>
            <p className="text-sm font-medium text-signal-navy">Could not complete the request</p>
            <p className="mt-1 text-sm leading-6 text-muted">{errorMessage}</p>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !errorMessage && trains.length === 0 ? (
        <Card className="mt-5">
          <CardHeader>
            <CardTitle>No trains yet</CardTitle>
            <CardDescription>
              Create your first train to start building schedules and trips later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/trains/new" className={buttonClasses()}>
              <Plus className="h-4 w-4" />
              Create train
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {!errorMessage && trains.length > 0 ? (
        <Card className="mt-5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left">
              <thead className="bg-[#f4f6f3]">
                <tr className="border-b border-track-mist">
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Train
                  </th>
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Route
                  </th>
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Time
                  </th>
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Fare
                  </th>
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Seats left
                  </th>
                  <th className="px-4 py-3 font-mono text-[0.65rem] tracking-[0.08em] text-mauve-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {trains.map((train) => (
                  <tr key={train._id} className="border-b border-track-mist last:border-b-0">
                    <td className="px-4 py-4 align-top">
                      <p className="text-sm font-medium text-signal-navy">{train.name}</p>
                      <p className="mt-1 font-mono text-xs text-muted">#{train.number}</p>
                      <p className="mt-1 font-mono text-xs text-muted">{train.journeyDate}</p>
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-gray-400">
                      {train.origin} to {train.destination}
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-gray-400">
                      <p>
                        {train.departureTime} - {train.arrivalTime}
                      </p>
                      <p className="mt-1 font-mono text-xs text-gray-400/80">{train.timezone}</p>
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-gray-400">
                      {formatBdt(train.fare.amountMinor)}
                    </td>
                    <td className="px-4 py-4 align-top text-sm text-gray-400">
                      <p className="font-medium text-signal-navy">
                        {formatSeatsLeft(train.seatsLeft)}
                      </p>
                      <p className="mt-1 text-xs text-gray-400/80">Across scheduled trips</p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/dashboard/trains/${train._id}`}
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                          title="View train"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Link>
                        <Link
                          href={`/dashboard/trains/${train._id}/update-train`}
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                          title="Update train"
                        >
                          <Pencil className="h-4 w-4" />
                          Update
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDelete(train)}
                          disabled={deletingId === train._id}
                          title="Delete train"
                        >
                          <Trash2 className="h-4 w-4" />
                          {deletingId === train._id ? "Deleting" : "Delete"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function DashboardTrainsPage() {
  return (
    <StaffAccessGate>
      <DashboardTrainsPageContent />
    </StaffAccessGate>
  );
}

