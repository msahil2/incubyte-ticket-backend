import express from 'express';
import type { RouteInfo } from '../types.js';

const router = express.Router();

// routes
import { healthRouterInfo } from './health.route.js';
import { authRouterInfo } from './auth/route.js';
import { eventRouteInfo } from './event/route.js';
import { bookingRouteInfo } from './booking/route.js';

// routes
const routes: RouteInfo[] = [
    healthRouterInfo,
    authRouterInfo,
    eventRouteInfo,
    bookingRouteInfo,
];

routes.forEach(({ path, route }) => {
    router.use(path, route);
});

export default router;

