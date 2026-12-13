
import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import EventModel from "../../models/event.model.js";
import BookingModel from "../../models/booking.model.js";
import { createError, getAuthenticatedUser } from "../../utils/routeUtil.js";
import { EVENT_CATEGORIES } from "../../types/constant.js";
import { createEventSchema } from "../../domains/events/schema.js";

type AppError = Error & { statusCode: number };

type AuthPayload = {
    email: string;
    role: string;
};

const isValidObjectId = (id: string): boolean => {
    return mongoose.Types.ObjectId.isValid(id);
};

const getAuthPayload = (req: Request): AuthPayload | undefined => {
    return (req as Request & { user?: AuthPayload }).user;
};

const getPagination = (req: Request) => {
    const page = Math.max(
        1,
        Number.parseInt(req.query.page as string, 10) || 1
    );

    const requestedLimit =
        Number.parseInt(req.query.limit as string, 10) || 20;

    const limit = Math.min(Math.max(1, requestedLimit), 100);
    const skip = (page - 1) * limit;

    return { page, limit, skip };
};

const getEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { page, limit, skip } = getPagination(req);
        const filter: Record<string, unknown> = {};

        if (req.query.category) {
            const category = req.query.category as string;

            if (!EVENT_CATEGORIES.includes(category as never)) {
                throw createError("Invalid event category", 400);
            }

            filter.category = category;
        }

        const [events, total] = await Promise.all([
            EventModel.find(filter)
                .sort({ dateTime: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            EventModel.countDocuments(filter),
        ]);

        res.status(200).json({
            message: "Events fetched successfully",
            data: events,
            page,
            limit,
            total,
        });
    } catch (error) {
        next(error);
    }
};

const searchEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { page, limit, skip } = getPagination(req);

        const searchTerm = (
            (req.query.search ?? req.query.q) as string | undefined
        )?.trim();

        const filter: Record<string, unknown> = {};

        if (searchTerm) {
            const escapedSearch = searchTerm.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(escapedSearch, "i");

            filter.$or = [
                { name: searchRegex },
                { venue: searchRegex },
                { code: searchRegex },
                { category: searchRegex },
            ];
        }

        if (req.query.category) {
            const category = req.query.category as string;

            if (!EVENT_CATEGORIES.includes(category as never)) {
                throw createError("Invalid event category", 400);
            }

            filter.category = category;
        }

        const [events, total] = await Promise.all([
            EventModel.find(filter)
                .sort({ dateTime: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            EventModel.countDocuments(filter),
        ]);

        res.status(200).json({
            message: "Events searched successfully",
            data: events,
            page,
            limit,
            total,
        });
    } catch (error) {
        next(error);
    }
};

const createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authPayload = getAuthPayload(req);

        if (!authPayload) {
            throw createError(
                "Authentication required",
                401,
                "UNAUTHORIZED"
            );
        }

        if (authPayload.role !== "admin") {
            throw createError("Admin access required", 403, "FORBIDDEN");
        }

        const parsed = createEventSchema.safeParse(req.body);

        if (!parsed.success) {
            throw createError(
                parsed.error.issues[0]?.message ?? "Validation failed",
                400,
                "VALIDATION_ERROR"
            );
        }

        const user = await getAuthenticatedUser(req as any);

        const event = await EventModel.create({
            ...parsed.data,
            createdBy: user._id.toString(),
        });

        res.status(201).json({
            message: "Event created successfully",
            data: event,
        });
    } catch (error) {
        if (error instanceof mongoose.Error.ValidationError) {
            next(createError(error.message, 400, "VALIDATION_ERROR"));
            return;
        }

        if (
            error instanceof Error &&
            "code" in error &&
            error.code === 11000
        ) {
            next(createError("Event code already exists", 409));
            return;
        }

        next(error);
    }
};

const updateEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;

        if (typeof id !== "string" || !isValidObjectId(id)) {
            throw createError("Invalid event ID", 400);
        }

        const allowedFields = [
            "code",
            "name",
            "venue",
            "category",
            "dateTime",
            "ticketPrice",
            "seatsAvailable",
            "totalSeats",
        ] as const;

        const updateData: Record<string, unknown> = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        }

        if (Object.keys(updateData).length === 0) {
            throw createError(
                "No valid fields provided for update",
                400
            );
        }

        if (
            updateData.category !== undefined &&
            !EVENT_CATEGORIES.includes(updateData.category as never)
        ) {
            throw createError("Invalid event category", 400);
        }

        const updatedEvent = await EventModel.findByIdAndUpdate(
            id,
            { $set: updateData },
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!updatedEvent) {
            throw createError("Event not found", 404);
        }

        res.status(200).json({
            message: "Event updated successfully",
            data: updatedEvent,
        });
    } catch (error) {
        if (error instanceof mongoose.Error.ValidationError) {
            next(createError(error.message, 400));
            return;
        }

        if (
            error instanceof Error &&
            "code" in error &&
            error.code === 11000
        ) {
            next(createError("Event code already exists", 409));
            return;
        }

        next(error);
    }
};

const deleteEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;

        if (typeof id !== "string" || !isValidObjectId(id)) {
            throw createError("Invalid event ID", 400);
        }

        const deletedEvent = await EventModel.findByIdAndDelete(id);

        if (!deletedEvent) {
            throw createError("Event not found", 404);
        }

        res.status(204).send();
    } catch (error) {
        next(error);
    }
};

const bookTickets = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    let reservedEventId: string | undefined;
    let reservedTickets = 0;

    try {
        const { id } = req.params;
        const { tickets } = req.body;

        if (typeof id !== "string" || !isValidObjectId(id)) {
            throw createError("Invalid event ID", 400);
        }

        if (
            typeof tickets !== "number" ||
            !Number.isInteger(tickets) ||
            tickets < 1
        ) {
            throw createError(
                "tickets must be a whole number of at least 1",
                400,
                "INVALID_TICKET_COUNT"
            );
        }

        const user = await getAuthenticatedUser(req as any);
        const event = await EventModel.findById(id);

        if (!event) {
            throw createError(
                "Event not found",
                404,
                "EVENT_NOT_FOUND"
            );
        }

        if (event.dateTime <= new Date()) {
            throw createError(
                "This event has already started",
                409,
                "EVENT_ALREADY_STARTED"
            );
        }

        const ticketPriceAtBooking = event.ticketPrice;
        const totalPrice = ticketPriceAtBooking * tickets;

        const reservedEvent = await EventModel.findOneAndUpdate(
            {
                _id: id,
                dateTime: { $gt: new Date() },
                seatsAvailable: { $gte: tickets },
            },
            {
                $inc: {
                    seatsAvailable: -tickets,
                },
            },
            {
                returnDocument: "after",
            }
        );

        if (!reservedEvent) {
            const currentEvent = await EventModel.findById(id);

            if (!currentEvent) {
                throw createError(
                    "Event not found",
                    404,
                    "EVENT_NOT_FOUND"
                );
            }

            if (currentEvent.dateTime <= new Date()) {
                throw createError(
                    "This event has already started",
                    409,
                    "EVENT_ALREADY_STARTED"
                );
            }

            throw createError(
                `Only ${currentEvent.seatsAvailable} seat(s) available`,
                400,
                "INSUFFICIENT_SEATS"
            );
        }

        reservedEventId = id;
        reservedTickets = tickets;

        const booking = await BookingModel.create({
            user: user._id,
            event: reservedEvent._id,
            tickets,
            ticketPriceAtBooking,
            totalPrice,
            bookedAt: new Date(),
            status: "confirmed",
        });

        res.status(201).json(booking);
    } catch (error) {
        if (reservedEventId && reservedTickets > 0) {
            await EventModel.findByIdAndUpdate(
                reservedEventId,
                {
                    $inc: {
                        seatsAvailable: reservedTickets,
                    },
                }
            );
        }

        if (error instanceof mongoose.Error.ValidationError) {
            next(
                createError(
                    error.message,
                    400,
                    "VALIDATION_ERROR"
                )
            );
            return;
        }

        next(error);
    }
};

const addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { seats } = req.body;

        if (typeof id !== "string" || !isValidObjectId(id)) {
            throw createError("Invalid event ID", 400);
        }

        if (
            typeof seats !== "number" ||
            !Number.isInteger(seats) ||
            seats < 1
        ) {
            throw createError(
                "seats must be a whole number of at least 1",
                400,
                "VALIDATION_ERROR"
            );
        }

        const authPayload = getAuthPayload(req);

        if (!authPayload) {
            throw createError(
                "Authentication required",
                401,
                "UNAUTHORIZED"
            );
        }

        if (authPayload.role !== "admin") {
            throw createError(
                "Admin access required",
                403,
                "FORBIDDEN"
            );
        }

        const updatedEvent = await EventModel.findByIdAndUpdate(
            id,
            {
                $inc: {
                    seatsAvailable: seats,
                    totalSeats: seats,
                },
            },
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!updatedEvent) {
            throw createError(
                "Event not found",
                404,
                "EVENT_NOT_FOUND"
            );
        }

        res.status(200).json(updatedEvent);
    } catch (error) {
        if (error instanceof mongoose.Error.ValidationError) {
            next(
                createError(
                    error.message,
                    400,
                    "VALIDATION_ERROR"
                )
            );
            return;
        }

        next(error);
    }
};

export default {
    getEvents,
    searchEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    bookTickets,
    addSeats,
};
