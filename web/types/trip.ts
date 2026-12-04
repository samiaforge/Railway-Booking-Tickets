export type TripStation = {
  name: string;
  code: string;
};

export type TripFare = {
  amountMinor: number;
  currency: "BDT";
};

export type Trip = {
  tripId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  origin: TripStation;
  destination: TripStation;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  durationMinutes: number;
  fare: TripFare;
  totalSeats: number;
  availableSeats: number;
  status: "scheduled" | "inactive";
};

export type DepartureWindow = "early" | "morning" | "afternoon" | "night";

export type TripSort = "departure" | "fare" | "duration" | "seats";
