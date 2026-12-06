import type { Request, Response } from "express";
import paymentService, { PaymentError } from "./payment.service.ts";

const clientBaseUrl = () => (process.env.WEB_URL ?? "http://localhost:3000").replace(/\/$/, "");

const getBody = (req: Request): Record<string, unknown> =>
  typeof req.body === "object" && req.body !== null && !Array.isArray(req.body)
    ? (req.body as Record<string, unknown>)
    : {};

const getBookingId = (body: Record<string, unknown>, req: Request) => {
  const valueA = typeof body.value_a === "string" ? body.value_a : "";
  const bodyBookingId = typeof body.bookingId === "string" ? body.bookingId : "";
  const queryBookingId = typeof req.query.bookingId === "string" ? req.query.bookingId : "";
  return valueA || bodyBookingId || queryBookingId || "";
};

const redirectWithBooking = (res: Response, target: "/payment/success" | "/payment/failure" | "/payment/cancel", bookingId: string) => {
  const url = new URL(`${clientBaseUrl()}${target}`);
  if (bookingId) url.searchParams.set("bookingId", bookingId);
  return res.redirect(303, url.toString());
};

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.send({ data: payments });
};

const initPayment = async (req: Request, res: Response) => {
  const user = req.authUser;
  if (!user) {
    return res.status(401).json({
      error: { code: "UNAUTHORIZED", message: "Authentication is required." },
    });
  }

  try {
    const body = getBody(req);
    const bookingId = body.bookingId ?? (typeof req.query.bookingId === "string" ? req.query.bookingId : undefined);
    const result = await paymentService.initPayment(user.id, bookingId);
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    console.error("Payment init failed", error);
    return res.status(500).json({ error: { code: "SERVICE_UNAVAILABLE", message: "Payment request could not be completed." } });
  }
};

// Course-style success callback: validate via service, then redirect by actual result.
const completePayment = async (req: Request, res: Response) => {
  const body = getBody(req);
  const bookingId = getBookingId(body, req);

  try {
    const result = await paymentService.completePayment(body) as { status?: string; received?: boolean };

    // Only a confirmed booking (or an already-confirmed duplicate) is a success.
    const target =
      result?.status === "confirmed" || result?.status === "duplicate"
        ? "/payment/success"
        : "/payment/failure";

    return redirectWithBooking(res, target, bookingId);
  } catch (error) {
    console.error("Payment success callback failed", error);
    return redirectWithBooking(res, "/payment/failure", bookingId);
  }
};

// IPN fallback (server-to-server). Same service, JSON response.
const ipn = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.completePayment(getBody(req));
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message } });
    }
    console.error("Payment IPN failed", error);
    return res.status(500).json({ error: { code: "PROCESSING_ERROR", message: "Payment could not be processed." } });
  }
};

const failPayment = (req: Request, res: Response) => {
  const body = getBody(req);
  return redirectWithBooking(res, "/payment/failure", getBookingId(body, req));
};

const cancelPayment = (req: Request, res: Response) => {
  const body = getBody(req);
  return redirectWithBooking(res, "/payment/cancel", getBookingId(body, req));
};

export default {
  getAllPayments,
  initPayment,
  completePayment,
  ipn,
  failPayment,
  cancelPayment,
};
