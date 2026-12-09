import { Router } from "express";
import { trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.routes.ts";
import { tripRouter } from "../modules/trip/trip.routes.ts";
import { bookingRouter } from "../modules/booking/booking.routes.ts";
import { adminRouter } from "../modules/admin/admin.routes.ts";


const router = Router()


router.use('/trains',trainRouter)
router.use('/payments', paymentRouter)
router.use('/trips', tripRouter)
router.use('/bookings', bookingRouter)
router.use("/availability", availabilityRouter)
router.use('/admin', adminRouter)


export default router;