import express, { Router } from 'express';
import type { RouteInfo } from '../types.js';

const router = express.Router();

// routes
import { healthRouterInfo } from './health.route.js';
import { authRouterInfo } from './auth/route.js';

// routes
const routes: RouteInfo[] = [
    healthRouterInfo,
    authRouterInfo,
];

routes.forEach(({ path, route }) => {
    router.use(path, route);
});

export default router;

