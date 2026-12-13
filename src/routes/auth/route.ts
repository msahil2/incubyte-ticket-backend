import express from "express";

// handlers
import authHandlers from "./handler.js";
import type { RouteInfo } from "../../types.js";

const authRouter = express.Router();

authRouter.post('/register', authHandlers.registerUser);
authRouter.post('/login', authHandlers.loginUser);

export const authRouterInfo: RouteInfo = {
    path: '/auth',
    route: authRouter,
}