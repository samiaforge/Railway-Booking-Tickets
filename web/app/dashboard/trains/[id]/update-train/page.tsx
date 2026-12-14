"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CircleCheck,
  CircleX,
  Info,
  RefreshCw,
  Save,
  TrainFront,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TimeSelect } from "@/components/ui/time-select";
import {
  getTrain,
  updateTrain,
  type Train,
  type TrainInput,
} from "@/lib/trains-api";
import { StaffAccessGate } from "@/components/dashboard/staff-access-gate";

type TrainForm = Omit<TrainInput, "fareBdt"> & {
  fareBdt: string;
};

const emptyTrain: TrainForm = {
  name: "",
  number: "",
  origin: "",
  destination: "",
  journeyDate: "",
  departureTime: "",
  arrivalTime: "",
  fareBdt: "",
};

function toTrainForm(train: Train): TrainForm {
  return {
    name: train.name,
    number: train.number,
    origin: train.origin,
    destination: train.destination,
    journeyDate: train.journeyDate,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    fareBdt: (train.fare.amountMinor / 100).toFixed(2),
  };
}

function EditTrainPageContent() {
  const params = useParams<{ id: string }>();
  const [train, setTrain] = React.useState<TrainForm>(emptyTrain);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [savedTrain, setSavedTrain] = React.useState<Train | null>(null);

  async function loadTrain() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await getTrain(params.id);
      setTrain(toTrainForm(data));
      setSavedTrain(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not load the train.");
    } finally {
      setIsLoading(false);
    }
  }

  React.useEffect(() => {
    async function loadInitialTrain() {
      try {
        const data = await getTrain(params.id);
        setTrain(toTrainForm(data));
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Could not load the train.");
      } finally {
        setIsLoading(false);
      }
    }

    void loadInitialTrain();
  }, [params.id]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const field = event.target.name as keyof TrainForm;

    setTrain({
      ...train,
      [field]: event.target.value,
    });
    setSavedTrain(null);
    setErrorMessage("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSavedTrain(null);
    setErrorMessage("");

    try {
      const saved = await updateTrain(params.id, {
        name: train.name,
        number: train.number,
        origin: train.origin,
        destination: train.destination,
        journeyDate: train.journeyDate,
        departureTime: train.departureTime,
        arrivalTime: train.arrivalTime,
        fareBdt: Number(train.fareBdt),
      });
      setSavedTrain(saved);
      setTrain(toTrainForm(saved));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not update the train.");
    } finally {
      setIsSaving(false);
    }
  }

  let content;

  if (isLoading) {
    content = (
      <Card className="mt-6">
        <CardContent>
          <p className="text-sm text-muted">Loading train details...</p>
        </CardContent>
      </Card>
    );
  } else if (errorMessage && !train.name) {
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
  } else {
    content = (
      <form onSubmit={handleSubmit} className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>Train information</CardTitle>
            <CardDescription>
              Update the identity, route endpoints, journey date, timing, or fixed fare.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Train name</Label>
              <Input
                id="name"
                name="name"
                value={train.name}
                onChange={handleChange}
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="number">Train number</Label>
              <Input
                id="number"
                name="number"
                value={train.number}
                onChange={handleChange}
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="origin">Origin</Label>
              <Input
                id="origin"
                name="origin"
                value={train.origin}
                onChange={handleChange}
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="destination">Destination</Label>
              <Input
                id="destination"
                name="destination"
                value={train.destination}
                onChange={handleChange}
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="journeyDate">Journey date</Label>
              <Input
                id="journeyDate"
                name="journeyDate"
                type="date"
                value={train.journeyDate}
                onChange={handleChange}
                required
              />
              <p className="text-xs leading-5 text-muted">
                Stored as a calendar date in Asia/Dhaka.
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="departureTime">Departure time</Label>
              <TimeSelect
                id="departureTime"
                name="departureTime"
                value={train.departureTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="arrivalTime">Arrival time</Label>
              <TimeSelect
                id="arrivalTime"
                name="arrivalTime"
                value={train.arrivalTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="fareBdt">Fare (BDT)</Label>
              <Input
                id="fareBdt"
                name="fareBdt"
                type="number"
                min="1"
                step="0.01"
                value={train.fareBdt}
                onChange={handleChange}
                inputMode="decimal"
                required
              />
              <p className="text-xs leading-5 text-muted">
                Editing the fare affects only trips generated afterwards.
              </p>
            </div>

            <div className="grid gap-2">
              <p className="text-sm font-medium text-signal-navy">Time zone</p>
              <div className="-mt-7 flex h-10 items-center rounded-sm border border-track-mist bg-[#f4f6f3] px-3 font-mono text-sm text-muted">
                Asia/Dhaka
              </div>
            </div>

            <div className="grid gap-2 sm:col-span-2">
              <p className="text-sm font-medium text-signal-navy">Capacity</p>
              <div className="flex min-h-10 items-center rounded-sm border border-track-mist bg-[#f4f6f3] px-3 text-sm text-muted">
                Fixed at 100 seats per trip. Capacity is not editable.
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted">
              Only the owner or an admin can save changes to this train.
            </p>
            <Button type="submit" disabled={isSaving || isLoading}>
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </CardFooter>
        </Card>

        {errorMessage ? (
          <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]" role="alert">
            <CardContent className="flex gap-3">
              <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-stop-red" />
              <div>
                <p className="text-sm font-medium text-signal-navy">Train not updated</p>
                <p className="mt-1 text-sm leading-6 text-muted">{errorMessage}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {savedTrain ? (
          <Card className="mt-6" role="status" aria-live="polite">
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-platform-green" />
                <div>
                  <p className="text-sm font-medium text-signal-navy">Train updated</p>
                  <p className="mt-1 text-sm text-muted">
                    {savedTrain.name} (#{savedTrain.number}) was saved for{" "}
                    {savedTrain.journeyDate}.
                  </p>
                </div>
              </div>
              <Link
                href={`/dashboard/trains/${savedTrain._id}`}
                className="text-sm text-muted underline underline-offset-4 transition-colors hover:text-signal-navy"
              >
                View train details
              </Link>
            </CardContent>
          </Card>
        ) : null}
      </form>
    );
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
            Update train
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            Change the saved train details. The journey date is stored on the train; scheduled
            trips remain separate.
          </p>
        </div>
      </header>

      <div className="mt-6 flex gap-3 border-l-2 border-signal-amber bg-white px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" />
        <p className="text-sm leading-6 text-muted">
          Saving requires ownership or admin access. Server-side checks decide whether the change
          is allowed.
        </p>
      </div>

      {content}
    </div>
  );
}

export default function EditTrainPage() {
  return (
    <StaffAccessGate>
      <EditTrainPageContent />
    </StaffAccessGate>
  );
}

