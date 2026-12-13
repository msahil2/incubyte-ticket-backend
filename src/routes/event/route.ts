import express from "express";

// handlers
import eventHandlers from "./handler.js";

import {authMiddleware} from "../../middleware/auth.middleware.js";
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

export const eventRouteInfo: RouteInfo = {
    path: '/events',
    route: eventRouter,
}