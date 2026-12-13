import type { Request, Response, NextFunction } from "express";
import { jwtService } from "../domains/users/jwt.js";
import { type UserJwtPayload } from "../domains/users/schema.js";

const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || authHeader.length === 0) {
        res.status(403).json({ message: "Forbidden" });
        return;
    }

    const accessToken = authHeader.split(" ")[1];

    if (!accessToken || accessToken.length === 0) {
        res.status(400).json({ message: "Bad Request" });
        return;
    }

    try {
        const payload = jwtService.validateAccessToken<UserJwtPayload>(
            "ACCESS",
            accessToken
        );

        (req as Request & { user?: UserJwtPayload }).user = payload;

        next();
    } catch (error) {
        res.status(403).json({ message: "Forbidden" });
    }
};

export { authMiddleware };