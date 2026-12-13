
import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import EventModel from "../../models/event.model.js";
import { EVENT_CATEGORIES } from "../../types/constant.js";

const createError = (message: string, statusCode: number): Error & { statusCode: number } => {
    const error = new Error(message) as Error & { statusCode: number };
    error.statusCode = statusCode;
    return error;
};

const isValidObjectId = (id: string): boolean => {
    return mongoose.Types.ObjectId.isValid(id);
};

const getPagination = (req: Request) => {
    const page = Math.max(1, Number.parseInt(req.query.page as string, 10) || 1);
    const requestedLimit = Number.parseInt(req.query.limit as string, 10) || 20;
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
            throw createError("No valid fields provided for update", 400);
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
                new: true,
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
    try {
        res.status(201).json({});
    } catch (error) {
        next(error);
    }
};

const addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        res.status(200).json({});
    } catch (error) {
        next(error);
    }
};

export default {
    getEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
    bookTickets,
    addSeats,
};
