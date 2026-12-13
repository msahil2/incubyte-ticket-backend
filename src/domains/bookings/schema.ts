import { z } from "zod";

export const createBookingSchema = z.object({
    user: z.string().min(1),

    event: z.string().min(1),

    tickets: z.number().int().min(1),

    ticketPriceAtBooking: z.number().min(0),

    totalPrice: z.number().min(0),

    bookedAt: z.coerce.date().optional(),

    status: z.enum(["confirmed", "cancelled"]).default("confirmed"),

    cancelledAt: z.coerce.date().optional(),
}).strict();
export type CreateBookingSchema = z.infer<typeof createBookingSchema>;

export const readBookingSchema = z.object({
    id: z.string(),

    user: z.string(),

    event: z.string(),

    tickets: z.number().int().min(1),

    ticketPriceAtBooking: z.number().min(0),

    totalPrice: z.number().min(0),

    bookedAt: z.date(),

    status: z.enum(["confirmed", "cancelled"]),

    cancelledAt: z.date().optional(),
});
export type ReadBookingSchema = z.infer<typeof readBookingSchema>;

export const updateBookingSchema = z.object({
    tickets: z.number().int().min(1).optional(),

    ticketPriceAtBooking: z.number().min(0).optional(),

    totalPrice: z.number().min(0).optional(),

    status: z.enum(["confirmed", "cancelled"]).optional(),

    cancelledAt: z.coerce.date().optional(),
}).strict();
export type UpdateBookingSchema = z.infer<typeof updateBookingSchema>;