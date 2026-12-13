
import type { Request, Response, NextFunction } from "express";

const getEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        res.status(200).json({
            message: "Events fetched successfully",
            data: [],
            page: 1,
            limit: 20,
            total: 0,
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
        res.status(200).json({
            message: "Events searched successfully",
            data: [],
            page: 1,
            limit: 20,
            total: 0,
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
        res.status(200).json({
            message: "Event updated successfully",
        });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        res.status(204).send();
    } catch (error) {
        next(error);
    }
};

export default {
    getEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
};
