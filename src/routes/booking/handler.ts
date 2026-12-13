import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import BookingModel from "../../models/booking.model.js";
import EventModel from "../../models/event.model.js";

import { createError, getAuthenticatedUser } from "../../utils/routeUtil.js";

const getMyBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const user = await getAuthenticatedUser(req as any);

        const bookings = await BookingModel.find({ user: user._id })
            .populate("event")
            .sort({ bookedAt: -1 });

        res.status(200).json({
            success: true,
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};

const cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const user = await getAuthenticatedUser(req as any);
        const { id } = req.params;

        if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
            throw createError("Invalid booking ID", 400, "INVALID_BOOKING_ID");
        }

        const booking = await BookingModel.findById(id);

        if (!booking) {
            throw createError("Booking not found", 404, "BOOKING_NOT_FOUND");
        }

        if (booking.user.toString() !== user._id.toString()) {
            throw createError(
                "You are not authorized to cancel this booking",
                403,
                "FORBIDDEN"
            );
        }

        const event = await EventModel.findById(booking.event);

        if (!event) {
            throw createError("Event not found", 404, "EVENT_NOT_FOUND");
        }

        if (event.dateTime <= new Date()) {
            throw createError("Booking cannot be cancelled after the event has started", 409, "EVENT_ALREADY_STARTED");
        }

        const cancelledBooking = await BookingModel.findOneAndUpdate(
            {
                _id: booking._id,
                user: user._id,
                status: "confirmed",
            },
            {
                $set: {
                    status: "cancelled",
                    cancelledAt: new Date(),
                },
            },
            {
                returnDocument: "after",
            }
        );

        if (!cancelledBooking) {
            throw createError("Booking has already been cancelled", 409, "BOOKING_ALREADY_CANCELLED");
        }

        await EventModel.findByIdAndUpdate(event._id, {
            $inc: {
                seatsAvailable: booking.tickets,
            },
        });

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: cancelledBooking,
        });
    } catch (error) {
        next(error);
    }
};

export default {
    getMyBookings,
    cancelBooking,
};