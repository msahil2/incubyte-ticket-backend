import { z } from "zod";
import { EVENT_CATEGORIES as CATEGORIES } from "../../types/constant.js";

export const createEventSchema = z.object({
    code: z.string().trim().toUpperCase().min(1),

    name: z.string().trim().min(1),

    venue: z.string().trim().min(1),

    category: z.enum(CATEGORIES),

    dateTime: z.coerce.date(),

    ticketPrice: z.number().min(0),

    seatsAvailable: z.number().int().min(0),

    totalSeats: z.number().int().min(0),

    createdBy: z.string().optional(),
}).strict();
export type CreateEventSchema = z.infer<typeof createEventSchema>;

export const readEventSchema = z.object({
    id: z.string(),

    code: z.string(),

    name: z.string(),

    venue: z.string(),

    category: z.enum(CATEGORIES),

    dateTime: z.date(),

    ticketPrice: z.number(),

    seatsAvailable: z.number().int(),

    totalSeats: z.number().int(),

    createdBy: z.string().optional(),

    createdAt: z.date(),

    updatedAt: z.date(),
});
export type ReadEventSchema = z.infer<typeof readEventSchema>;

export const updateEventSchema = z.object({
    code: z.string().trim().toUpperCase().min(1).optional(),

    name: z.string().trim().min(1).optional(),

    venue: z.string().trim().min(1).optional(),

    category: z.enum(CATEGORIES).optional(),

    dateTime: z.coerce.date().optional(),

    ticketPrice: z.number().min(0).optional(),

    seatsAvailable: z.number().int().min(0).optional(),

    totalSeats: z.number().int().min(0).optional(),
}).strict();
export type UpdateEventSchema = z.infer<typeof updateEventSchema>;