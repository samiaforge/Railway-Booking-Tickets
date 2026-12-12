import express, { Router } from "express";
import { requireAuth, requireRole } from "../../lib/require-auth.ts";
import { checkoutSessionRateLimit } from "../../lib/rate-limit.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

const urlencoded = express.urlencoded({ extended: false });

paymentRouter.get("/", requireAuth, requireRole(["admin"]), paymentController.getAllPayments);

// Checkout session (real). Only authenticated passengers can initiate for their own pending booking.
paymentRouter.post("/checkout-session", requireAuth, requireRole(["passenger"]), checkoutSessionRateLimit, paymentController.initPayment);

// SSLCommerz server-to-server IPN (fallback). Same idempotent service as /success.
paymentRouter.post("/ipn", urlencoded, paymentController.ipn);

// Browser callback/return routes.
paymentRouter.post("/success", urlencoded, paymentController.completePayment);
paymentRouter.post("/fail", urlencoded, paymentController.failPayment);
paymentRouter.post("/cancel", urlencoded, paymentController.cancelPayment);
