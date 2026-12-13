/**
 * Standalone seed runner: `npm run seed`
 *
 * Connects to the configured MongoDB, seeds the events collection when it is
 * empty, then disconnects. Useful for CI or a fresh database without booting
 * the whole API.
 */
import mongoose from "mongoose";

import { mongoService } from "../service/mongoService.js";
import { seedEventsIfEmpty } from "./events.seed.js";

const run = async (): Promise<void> => {
    try {
        await mongoService.establishConnection();
        const result = await seedEventsIfEmpty();
        console.info(
            result.seeded
                ? `Seed complete — ${result.count} events created.`
                : `Nothing to seed — ${result.count} event(s) already in the database.`
        );
    } catch (error) {
        console.error("Event seed failed", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

void run();
