"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CircleCheck, CircleX, Info, Save, TrainFront } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TimeSelect } from "@/components/ui/time-select";
import { createTrain, type Train, type TrainInput } from "@/lib/trains-api";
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

function formatBdt(amountMinor: number) {
  return `BDT ${(amountMinor / 100).toFixed(2)}`;
}

function NewTrainPageContent() {
  const [train, setTrain] = React.useState<TrainForm>(emptyTrain);
  const [savedTrain, setSavedTrain] = React.useState<Train | null>(null);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);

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
      const saved = await createTrain({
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
      setTrain(emptyTrain);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not save the train.");
    } finally {
      setIsSaving(false);
    }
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
            New train
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            Enter the train identity, route endpoints, journey date, timing, and fixed fare.
            The train is saved to the database with your user ID as the owner.
          </p>
        </div>
      </header>

      <div className="mt-6 flex gap-3 border-l-2 border-signal-amber bg-white px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" />
        <p className="text-sm leading-6 text-muted">
          Saving requires an operator or admin session. Operators can only read,
          edit, and delete trains they created.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>Train information</CardTitle>
            <CardDescription>
              All fields are required. Times use Bangladesh Standard Time.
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
                placeholder="Suborno Demo Express"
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
                placeholder="701"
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
                placeholder="Dhaka"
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
                placeholder="Chittagong"
                autoComplete="off"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="journeyDate">Journey date</Label>
              <DatePicker
                id="journeyDate"
                name="journeyDate"
                value={train.journeyDate}
                onChange={(value) => {
                  setTrain({ ...train, journeyDate: value });
                  setSavedTrain(null);
                  setErrorMessage("");
                }}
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
                placeholder="620.00"
                inputMode="decimal"
                required
              />
              <p className="text-xs leading-5 text-muted">
                Sent in BDT and stored as poisha in the database.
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

          <CardFooter>
            <p className="text-xs leading-5 text-muted">
              The saved train records your user ID as its owner.
            </p>
            <Button type="submit" disabled={isSaving}>
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save train"}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {errorMessage ? (
        <Card className="mt-6 border-stop-red/40 bg-[#fdf3f2]" role="alert">
          <CardContent className="flex gap-3">
            <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-stop-red" />
            <div>
              <p className="text-sm font-medium text-signal-navy">Train not saved</p>
              <p className="mt-1 text-sm leading-6 text-muted">{errorMessage}</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {savedTrain ? (
        <Card className="mt-6" role="status" aria-live="polite">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CircleCheck className="h-5 w-5 text-platform-green" />
              Train saved
            </CardTitle>
            <CardDescription>
              The database record was created with you as the owner.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Train
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {savedTrain.name} ({savedTrain.number})
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Journey
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {savedTrain.origin} to {savedTrain.destination}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Journey date
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {savedTrain.journeyDate}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Time
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {savedTrain.departureTime} to {savedTrain.arrivalTime}
                </dd>
              </div>

              <div>
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Fare
                </dt>
                <dd className="mt-1 text-sm font-medium text-signal-navy">
                  {formatBdt(savedTrain.fare.amountMinor)}
                </dd>
                <dd className="mt-0.5 font-mono text-[0.68rem] text-muted">
                  {savedTrain.fare.amountMinor} poisha
                </dd>
              </div>

              <div className="sm:col-span-2">
                <dt className="font-mono text-[0.62rem] tracking-[0.08em] text-muted">
                  Owner
                </dt>
                <dd className="mt-1 break-all font-mono text-xs text-muted">
                  {savedTrain.createdBy}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function NewTrainPage() {
  return (
    <StaffAccessGate>
      <NewTrainPageContent />
    </StaffAccessGate>
  );
}

