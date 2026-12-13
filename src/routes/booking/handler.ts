import type { Request, Response, NextFunction } from "express";

const getMyBookings = async (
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

const cancelBooking = async (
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
    getMyBookings,
    cancelBooking,
};