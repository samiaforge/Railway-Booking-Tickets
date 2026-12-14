"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Pencil, RefreshCw, TrainFront } from "lucide-react";

import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getTrain, type Train } from "@/lib/trains-api";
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

function ViewTrainPageContent() {
  const params = useParams<{ id: string }>();
  const [train, setTrain] = React.useState<Train | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState("");

  async function loadTrain() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await getTrain(params.id);
      setTrain(data);
    } catch (error) {
      setTrain(null);
      setErrorMessage(error instanceof Error ? error.message : "Could not load the train.");
    } finally {
      setIsLoading(false);
    }
  }

  React.useEffect(() => {
    async function loadInitialTrain() {
      try {
        const data = await getTrain(params.id);
        setTrain(data);
      } catch (error) {
        setTrain(null);
        setErrorMessage(error instanceof Error ? error.message : "Could not load the train.");
      } finally {
        setIsLoading(false);
      }
    }

    void loadInitialTrain();
  }, [params.id]);

  let content;

  if (isLoading) {
    content = (
      <Card className="mt-6">
        <CardContent>
          <p className="text-sm text-muted">Loading train details...</p>
        </CardContent>
      </Card>
    );
  } else if (errorMessage) {
    content = (
      <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-signal-navy">Could not load train</p>
            <p className="mt-1 text-sm leading-6 text-muted">{errorMessage}</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadTrain}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  } else if (train) {
    content = (
      <Card className="mt-6">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>
              {train.name} <span className="font-mono text-sm">#{train.number}</span>
            </CardTitle>
            <CardDescription>
              Train details and live available-seat count across scheduled trips.
            </CardDescription>
          </div>
          <Link
            href={`/dashboard/trains/${train._id}/update-train`}
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <Pencil className="h-4 w-4" />
            Update train
          </Link>
        </CardHeader>

        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Route
              </dt>
              <dd className="mt-1 text-sm font-medium text-signal-navy">
                {train.origin} to {train.destination}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Journey date
              </dt>
              <dd className="mt-1 font-mono text-sm text-signal-navy">{train.journeyDate}</dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Seats left
              </dt>
              <dd className="mt-1 text-sm font-medium text-signal-navy">
                {formatSeatsLeft(train.seatsLeft)}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Departure
              </dt>
              <dd className="mt-1 font-mono text-sm text-signal-navy">
                {train.departureTime} {train.timezone}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Arrival
              </dt>
              <dd className="mt-1 font-mono text-sm text-signal-navy">
                {train.arrivalTime} {train.timezone}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Fixed fare
              </dt>
              <dd className="mt-1 text-sm font-medium text-signal-navy">
                {formatBdt(train.fare.amountMinor)}
              </dd>
            </div>

            <div>
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Capacity per trip
              </dt>
              <dd className="mt-1 text-sm font-medium text-signal-navy">{train.capacity}</dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted uppercase">
                Owner
              </dt>
              <dd className="mt-1 break-all font-mono text-xs text-muted">{train.createdBy}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    );
  } else {
    content = null;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/dashboard/trains"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-signal-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to trains
      </Link>

      <header className="mt-5 flex items-start gap-4">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#f2ce2e] text-signal-navy">
          <TrainFront className="h-5 w-5" />
        </span>
        <div>
          <h1 className="-mt-2 text-[2rem] font-semibold tracking-[-0.04em] text-signal-navy sm:text-[2.5rem]">
            Train details
          </h1>
         
        </div>
      </header>

      {content}
    </div>
  );
}

export default function ViewTrainPage() {
  return (
    <StaffAccessGate>
      <ViewTrainPageContent />
    </StaffAccessGate>
  );
}

