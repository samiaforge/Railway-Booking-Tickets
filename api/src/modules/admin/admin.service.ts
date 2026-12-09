import { bookingsCollection } from "../booking/booking.model.ts";

export type TopTrainSummary = {
  trainId: string;
  trainName: string;
  trainNumber: string;
  confirmedTickets: number;
};

export type DashboardSummary = {
  confirmedTickets: number;
  totalBookingsLast7Days: number;
  bookingStatusBreakdown: {
    pending_payment: number;
    confirmed: number;
    cancelled: number;
  };
  revenueMinor: number;
  seatsSold: number;
  currency: "BDT";
  topTrains: TopTrainSummary[];
};

type StatusCountRow = {
  _id: string;
  count: number;
};

type ConfirmedRow = {
  confirmedTickets: number;
  revenueMinor: number;
  seatsSold: number;
};

type CountRow = {
  count: number;
};

type TopTrainRow = {
  trainId: string;
  trainName?: string;
  trainNumber?: string;
  confirmedTickets: number;
};

const EMPTY_SUMMARY: DashboardSummary = {
  confirmedTickets: 0,
  totalBookingsLast7Days: 0,
  bookingStatusBreakdown: {
    pending_payment: 0,
    confirmed: 0,
    cancelled: 0,
  },
  revenueMinor: 0,
  seatsSold: 0,
  currency: "BDT",
  topTrains: [],
};

const getDashboardSummary = async (): Promise<DashboardSummary> => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [result] = await bookingsCollection
    .aggregate<{
      statusBreakdown: StatusCountRow[];
      confirmed: ConfirmedRow[];
      last7Days: CountRow[];
      topTrains: TopTrainRow[];
    }>([
      {
        $facet: {
          statusBreakdown: [
            {
              $match: {
                bookingStatus: { $in: ["pending_payment", "confirmed", "cancelled"] },
              },
            },
            {
              $group: {
                _id: "$bookingStatus",
                count: { $sum: 1 },
              },
            },
          ],
          confirmed: [
            { $match: { bookingStatus: "confirmed" } },
            {
              $group: {
                _id: null,
                confirmedTickets: { $sum: 1 },
                revenueMinor: { $sum: "$totalFareMinor" },
                seatsSold: { $sum: { $size: "$seatNumbers" } },
              },
            },
          ],
          last7Days: [
            { $match: { createdAt: { $gte: sevenDaysAgo } } },
            { $count: "count" },
          ],
          topTrains: [
            { $match: { bookingStatus: "confirmed" } },
            { $group: { _id: "$tripId", confirmedTickets: { $sum: 1 } } },
            {
              $lookup: {
                from: "trips",
                localField: "_id",
                foreignField: "_id",
                as: "trip",
              },
            },
            { $unwind: "$trip" },
            {
              $group: {
                _id: "$trip.trainId",
                confirmedTickets: { $sum: "$confirmedTickets" },
              },
            },
            { $sort: { confirmedTickets: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: "trains",
                localField: "_id",
                foreignField: "_id",
                as: "train",
              },
            },
            { $unwind: { path: "$train", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                _id: 0,
                trainId: { $toString: "$_id" },
                trainName: { $ifNull: ["$train.name", "Unknown train"] },
                trainNumber: { $ifNull: ["$train.number", "-"] },
                confirmedTickets: 1,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  if (!result) {
    return EMPTY_SUMMARY;
  }

  const breakdown = { ...EMPTY_SUMMARY.bookingStatusBreakdown };
  for (const row of result.statusBreakdown) {
    if (
      row._id === "pending_payment" ||
      row._id === "confirmed" ||
      row._id === "cancelled"
    ) {
      breakdown[row._id] = row.count;
    }
  }

  const confirmed = result.confirmed[0];

  return {
    confirmedTickets: confirmed?.confirmedTickets ?? 0,
    totalBookingsLast7Days: result.last7Days[0]?.count ?? 0,
    bookingStatusBreakdown: breakdown,
    revenueMinor: confirmed?.revenueMinor ?? 0,
    seatsSold: confirmed?.seatsSold ?? 0,
    currency: "BDT",
    topTrains: result.topTrains.map((row) => ({
      trainId: row.trainId,
      trainName: row.trainName ?? "Unknown train",
      trainNumber: row.trainNumber ?? "-",
      confirmedTickets: row.confirmedTickets,
    })),
  };
};

export default {
  getDashboardSummary,
};
