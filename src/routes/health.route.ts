import { Router, type Request, type Response } from "express";
import { type RouteInfo } from "../types.js";

const healthRouter = Router();

healthRouter.get('/', async (req: Request, res: Response) => {
    return res.status(200)
        .json({message: 'Service is healthy'});
});

export const healthRouterInfo: RouteInfo = {
    path: '/health',
    route: healthRouter,
};