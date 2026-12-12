import { Router } from "express";

export type RouteInfo = {
    path: string;
    route: Router;
}