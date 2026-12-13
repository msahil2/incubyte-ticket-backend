import express from "express";

// handlers
import bookingHandlers from "./handler.js";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import type { RouteInfo } from "../../types.js";

const bookingRouter = express.Router();

bookingRouter.get(
    "/me",
    authMiddleware,
    bookingHandlers.getMyBookings
);

bookingRouter.post(
    "/:id/cancel",
    authMiddleware,
    bookingHandlers.cancelBooking
);

export const bookingRouteInfo: RouteInfo = {
    path: "/bookings",
    route: bookingRouter,
};