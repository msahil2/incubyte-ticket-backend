/**
 * Reset runner: `npm run seed:reset`
 *
 * - Deletes every booking.
 * - Restores the seat counts (and any missing events) from the seed data.
 *
 * Existing events are updated in place by `code`, so ids, dates and any
 * admin-created events are preserved.
 */
import mongoose from "mongoose";

import { mongoService } from "../service/mongoService.js";
import BookingModel from "../models/booking.model.js";
import EventModel from "../models/event.model.js";
import { eventSeeds } from "./events.seed.js";

const run = async (): Promise<void> => {
    try {
        await mongoService.establishConnection();

        const removed = await BookingModel.deleteMany({});
        console.info(`[reset] Deleted ${removed.deletedCount ?? 0} booking(s).`);

        const result = await EventModel.bulkWrite(
            eventSeeds.map((event) => ({
                updateOne: {
                    filter: { code: event.code.toUpperCase() },
                    update: {
                        $set: {
                            seatsAvailable: event.seatsAvailable,
                            totalSeats: event.totalSeats,
                        },
                        $setOnInsert: {
                            name: event.name,
                            venue: event.venue,
                            category: event.category,
                            dateTime: event.dateTime,
                            ticketPrice: event.ticketPrice,
                        },
                    },
                    upsert: true,
                },
            }))
        );

        console.info(
            `[reset] Seat counts restored — ${result.modifiedCount} event(s) updated, ` +
                `${result.upsertedCount} created.`
        );
    } catch (error) {
        console.error("Reset failed", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

void run();
