import type { Request, Response, NextFunction } from "express";
import { JwtService } from "../domains/users/jwt.js";

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || authHeader.length === 0) {
        return res.status(403).json({ message: 'Forbidden' });
    }
    const accessToken = authHeader.split(' ')[1];
    if (!accessToken || accessToken.length === 0) {
        return res.status(400).json({ message: 'Bad Request' });
    }
    // auth token check
    try {
        const payload = JwtService.validateAccessToken(accessToken, '');
        // payload role..../business logic
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Forbidden' });
    }
}