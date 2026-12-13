import type { Request, Response, NextFunction } from "express";
import { jwtService } from "../domains/users/jwt.js";
import { type UserJwtPayload } from "../domains/users/schema.js";

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader.length === 0) {
        return res.status(403).json({ message: 'Forbidden' });
    }
    const accessToken = authHeader.split(' ')[1];
    if (!accessToken || accessToken.length === 0) {
        return res.status(400).json({ message: 'Bad Request' });
    }
    try {
        jwtService.validateAccessToken<UserJwtPayload>('ACCESS', accessToken);
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Forbidden' });
    }
}