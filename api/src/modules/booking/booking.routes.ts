import { Router } from "express";
import { requireAuth } from "../../lib/require-auth.ts";
import { holdRateLimit } from "../../lib/rate-limit.ts";
import bookingController from "./booking.controller.ts";
import { bookingsCollection } from "./booking.model.ts";

export const bookingRouter = Router();

bookingRouter.post("/hold", requireAuth, holdRateLimit, bookingController.createHold);
bookingRouter.get("/", requireAuth, bookingController.listBookings);


// bookingRouter.get('/agg', async(req,res) =>{
    // const pipeline =[
    //     // {
    //     //     $match : {
    //     //         bookingStatus: 'confirmed'
    //     //     }
    //     // },

    //     {
    //         $project: {
    //             fare:1
    //         }
    //     },

    //     {
    //         $limit: 5
    //     }
    // ]


    // const pipeline = [
    //     {
    //         $group : {
    //             _id : '$bookingStatus'
    //         },
    //         // totalPassengers : {
    //         //     $sum: '$passengers'
    //         // }

    //     }
    // ]




//     const pipeline = [
//         {
//             $addFields : {
//                 userObjectId : {
//                     $toObjectId : '$userId'
//                 }
//             }
//         },

//         {
//             $lookup : {
//                 from: 'user',
//                 localField: 'userObjectId',
//                 foreignField: '_id',
//                 as: 'user'
//             }
//         }
//     ]

//     const result = await bookingsCollection.aggregate(pipeline).toArray()
//     res.send(result)

// })



bookingRouter.get("/:bookingId", requireAuth, bookingController.getBooking);
