import { bookingsCollection } from "../booking/booking.model.ts";
import { paymentsCollection } from "../payment/payment.model.ts";

type ChatUser = {
  id: string;
  roles: string[];
};

function formatMoney(amountMinor: number | null | undefined, currency = "BDT") {
  if (typeof amountMinor !== "number") return null;
  return `${currency} ${(amountMinor / 100).toFixed(2)}`;
}

export async function buildChatDataContext(user: ChatUser) {
  const isStaff = user.roles.some((role) => role === "admin" || role === "operator");

  if (isStaff) {
    const [latestPayment, latestConfirmedBooking] = await Promise.all([
      paymentsCollection.find().sort({ createdAt: -1 }).limit(1).next(),
      bookingsCollection
        .find({ bookingStatus: "confirmed" })
        .sort({ confirmedAt: -1, createdAt: -1 })
        .limit(1)
        .next(),
    ]);

    return {
      role: user.roles.includes("admin") ? "admin" : "operator",
      latestPayment: latestPayment
        ? {
            paymentId: String(latestPayment._id),
            bookingId: String(latestPayment.bookingId),
            tranId: latestPayment.tranId,
            validationId: latestPayment.validationId,
            bankTranId: latestPayment.bankTranId,
            status: latestPayment.status,
            amount: formatMoney(
              typeof latestPayment.amount?.amountMinor === "number"
                ? latestPayment.amount.amountMinor
                : Number(latestPayment.amount?.amountMinor ?? 0),
              latestPayment.currency,
            ),
            createdAt: latestPayment.createdAt,
            updatedAt: latestPayment.updatedAt,
          }
        : null,
      latestConfirmedBooking: latestConfirmedBooking
        ? {
            bookingId: String(latestConfirmedBooking._id),
            bookingReference: latestConfirmedBooking.bookingReference,
            bookingStatus: latestConfirmedBooking.bookingStatus,
            paymentStatus: latestConfirmedBooking.paymentStatus,
            totalFare: formatMoney(latestConfirmedBooking.totalFareMinor, latestConfirmedBooking.fare?.currency),
            confirmedAt: latestConfirmedBooking.confirmedAt,
            createdAt: latestConfirmedBooking.createdAt,
          }
        : null,
      note: "Staff can access system-wide latest payment/booking records.",
    };
  }

  const latestBooking = await bookingsCollection
    .find({ userId: user.id })
    .sort({ createdAt: -1 })
    .limit(1)
    .next();

  const latestPayment = latestBooking?._id
    ? await paymentsCollection.find({ bookingId: latestBooking._id }).sort({ createdAt: -1 }).limit(1).next()
    : null;

  return {
    role: "passenger",
    latestBooking: latestBooking
      ? {
          bookingId: String(latestBooking._id),
          bookingReference: latestBooking.bookingReference,
          bookingStatus: latestBooking.bookingStatus,
          paymentStatus: latestBooking.paymentStatus,
          seatNumbers: latestBooking.seatNumbers,
          totalFare: formatMoney(latestBooking.totalFareMinor, latestBooking.fare?.currency),
          confirmedAt: latestBooking.confirmedAt,
          createdAt: latestBooking.createdAt,
        }
      : null,
    latestPayment: latestPayment
      ? {
          paymentId: String(latestPayment._id),
          bookingId: String(latestPayment.bookingId),
          tranId: latestPayment.tranId,
          validationId: latestPayment.validationId,
          bankTranId: latestPayment.bankTranId,
          status: latestPayment.status,
          amount: formatMoney(
            typeof latestPayment.amount?.amountMinor === "number"
              ? latestPayment.amount.amountMinor
              : Number(latestPayment.amount?.amountMinor ?? 0),
            latestPayment.currency,
          ),
          createdAt: latestPayment.createdAt,
          updatedAt: latestPayment.updatedAt,
        }
      : null,
    note: "Passenger can access only their own booking/payment records.",
  };
}
