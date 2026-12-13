import EventModel from "../models/event.model.js";
import type { CreateEventSchema } from "../domains/events/schema.js";

/**
 * Seed data inserted only when the `events` collection is empty.
 *
 * Dates are calculated relative to the seed run so the events are always in
 * the future (the UI disables booking/cancelling for past events).
 */
type SeedEvent = Omit<CreateEventSchema, "createdBy">;

const inDays = (days: number, hour = 19, minute = 30): Date => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, minute, 0, 0);
    return date;
};

const eventSeeds: SeedEvent[] = [
    {
        code: "WAV-001",
        name: "Neon Nights Music Festival",
        venue: "Jio World Garden, Mumbai",
        category: "concert",
        dateTime: inDays(14, 18, 0),
        ticketPrice: 1499,
        seatsAvailable: 4,
        totalSeats: 8,
    },
    {
        code: "CNF-002",
        name: "NextGen AI Summit 2026",
        venue: "Hyderabad International Convention Centre",
        category: "conference",
        dateTime: inDays(21, 9, 30),
        ticketPrice: 2999,
        seatsAvailable: 2,
        totalSeats: 4,
    },
    {
        code: "SPT-003",
        name: "Mumbai vs Chennai — T20 Clash",
        venue: "Wankhede Stadium, Mumbai",
        category: "sports",
        dateTime: inDays(7, 19, 30),
        ticketPrice: 1200,
        seatsAvailable: 4,
        totalSeats: 8,
    },
    {
        code: "THR-004",
        name: "The Mousetrap — Live Theatre",
        venue: "NCPA, Nariman Point, Mumbai",
        category: "theatre",
        dateTime: inDays(10, 20, 0),
        ticketPrice: 899,
        seatsAvailable: 2,
        totalSeats: 4,
    },
    {
        code: "WAV-005",
        name: "Sunburn Arena — Electronic Night",
        venue: "Phoenix Marketcity, Pune",
        category: "concert",
        dateTime: inDays(18, 17, 0),
        ticketPrice: 2499,
        seatsAvailable: 4,
        totalSeats: 8,
    },
    {
        code: "CNF-006",
        name: "Product Design Bootcamp",
        venue: "WeWork BKC, Mumbai",
        category: "conference",
        dateTime: inDays(30, 10, 0),
        ticketPrice: 1999,
        seatsAvailable: 2,
        totalSeats: 4,
    },
    {
        code: "SPT-007",
        name: "Pro Kabaddi League Finals",
        venue: "Gachibowli Indoor Stadium, Hyderabad",
        category: "sports",
        dateTime: inDays(25, 20, 0),
        ticketPrice: 750,
        seatsAvailable: 4,
        totalSeats: 8,
    },
    {
        code: "THR-008",
        name: "Hamlet — A Modern Retelling",
        venue: "Prithvi Theatre, Mumbai",
        category: "theatre",
        dateTime: inDays(35, 19, 0),
        ticketPrice: 650,
        seatsAvailable: 2,
        totalSeats: 4,
    },
];

export interface SeedResult {
    seeded: boolean;
    count: number;
}

/**
 * Inserts the sample events when the events collection has no documents.
 *
 * Safe to call on every boot: an existing collection is left untouched, and
 * the unique `code` index means a concurrent seed can only be a no-op.
 */
export const seedEventsIfEmpty = async (): Promise<SeedResult> => {
    const existing = await EventModel.estimatedDocumentCount();

    if (existing > 0) {
        console.info(
            `[seed] Skipping event seed — ${existing} event(s) already exist.`
        );
        return { seeded: false, count: existing };
    }

    try {
        const created = await EventModel.insertMany(
            eventSeeds.map((event) => ({
                ...event,
                code: event.code.toUpperCase(),
            }))
        );

        console.info(`[seed] Inserted ${created.length} sample events.`);
        return { seeded: true, count: created.length };
    } catch (error) {
        // Another instance may have seeded between the count and the insert.
        if (error instanceof Error && "code" in error && error.code === 11000) {
            const count = await EventModel.estimatedDocumentCount();
            console.info(
                `[seed] Events were already seeded concurrently — ${count} event(s) present.`
            );
            return { seeded: false, count };
        }

        throw error;
    }
};

export { eventSeeds };
