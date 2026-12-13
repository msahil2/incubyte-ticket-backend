import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export interface AppError extends Error {
    statusCode?: number;
    code?: number;
}

export const errorMiddleware = (
    err: AppError,
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    if (err instanceof ZodError || err?.name === "ZodError") {
        const zodErr = err as ZodError;
        res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: zodErr.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
        });
        return;
    }

    if (err.code === 11000) {
        res.status(409).json({
            success: false,
            message: "Email already exists",
        });
        return;
    }

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message:
            statusCode === 500
                ? "Internal Server Error"
                : err.message,
    });
};
