import UserModel from "../models/user.model.js";

export interface AppError extends Error {
    statusCode: number;
    code?: string;
}

export const createError = (message: string, statusCode: number, code?: string): AppError => {
    const error = new Error(message) as AppError;
    error.statusCode = statusCode;
    error.code = code || '500';
    return error;
};

export const getAuthenticatedUser = async (req: Request) => {
    const authReq = req as Request & {
        user?: {
            email?: string;
            name?: string;
            role?: string;
        };
    };

    const email = authReq.user?.email;

    if (!email) {
        throw createError("Unauthorized", 401, "UNAUTHORIZED");
    }

    const user = await UserModel.findOne({ email });

    if (!user) {
        throw createError("User not found", 404, "USER_NOT_FOUND");
    }

    return user;
};