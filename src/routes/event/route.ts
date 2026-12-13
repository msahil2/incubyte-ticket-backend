
import express from "express";

// handlers
import eventHandlers from "./handler.js";

import { authMiddleware } from "../../middleware/auth.middleware.js";
import type { RouteInfo } from "../../types.js";

const eventRouter = express.Router();

eventRouter.get(
    "/",
    authMiddleware,
    eventHandlers.getEvents
);

eventRouter.get(
    "/search",
    authMiddleware,
    eventHandlers.searchEvents
);

eventRouter.post(
    "/",
    authMiddleware,
    eventHandlers.createEvent
);

eventRouter.put(
    "/:id",
    authMiddleware,
    eventHandlers.updateEvent
);

eventRouter.delete(
    "/:id",
    authMiddleware,
    eventHandlers.deleteEvent
);

eventRouter.post(
    "/:id/book",
    authMiddleware,
    eventHandlers.bookTickets
);

eventRouter.post(
    "/:id/add-seats",
    authMiddleware,
    eventHandlers.addSeats
);

export const eventRouteInfo: RouteInfo = {
    path: "/events",
    route: eventRouter,
};
