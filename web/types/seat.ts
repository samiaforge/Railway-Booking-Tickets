export type SeatStatus = "available" | "held" | "booked";

export type TripSeat = {
  seatNumber: number;
  status: SeatStatus;
};

export type TripSeatsResponse = {
  tripId: string;
  totalSeats: number;
  seats: TripSeat[];
};
