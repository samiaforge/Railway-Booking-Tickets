import express, { Router } from "express";
import { requireAuth } from "../../lib/require-auth.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

const urlencoded = express.urlencoded({ extended: false });

paymentRouter.get("/", paymentController.getAllPayments);

// Checkout session (real). /init kept for backward compatibility with current web client.
paymentRouter.post("/checkout-session", requireAuth, paymentController.initPayment);
paymentRouter.get("/init", requireAuth, paymentController.initPayment);

// SSLCommerz server-to-server IPN (fallback). Same idempotent service as /success.
paymentRouter.post("/ipn", urlencoded, paymentController.ipn);

// Browser callback/return routes.
paymentRouter.post("/success", urlencoded, paymentController.completePayment);
paymentRouter.post("/fail", urlencoded, paymentController.failPayment);
paymentRouter.post("/cancel", urlencoded, paymentController.cancelPayment);
