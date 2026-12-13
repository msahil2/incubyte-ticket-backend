import type { Request, Response, NextFunction } from "express";
import * as argon2 from "argon2";
import { createUserSchema } from "../../domains/users/schema.js";
import UserModel from "../../models/user.model.js";
import { jwtService } from "../../domains/users/jwt.js";
import { loginDto } from "./dto.js";

const registerUser = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createUserSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.issues,
            });
            return;
        }

        const validatedUserData = parsed.data;

        const existingUser = await UserModel.findOne({
            email: validatedUserData.email,
        }).lean();

        if (existingUser) {
            res.status(409).json({
                message: `User with email '${validatedUserData.email}' already exists`,
            });
            return;
        }

        const hashedPassword = await argon2.hash(validatedUserData.password);

        const user = new UserModel({
            ...validatedUserData,
            password: hashedPassword,
        });
        const createdUser = await user.save();

        const accessToken = jwtService.generateAccessToken({
            name: createdUser.name,
            email: createdUser.email,
            role: createdUser.role,
        });

        const refreshToken = jwtService.generateRefreshToken({
            name: createdUser.name,
            email: createdUser.email,
            role: createdUser.role,
        });

        const { password: _password, ...userWithoutPassword } =
            createdUser.toObject();

        res.status(201).json({
            user: userWithoutPassword,
            token: {
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

const loginUser = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = loginDto.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({
                message: "Validation failed",
                errors: parsed.error.issues,
            });
            return;
        }

        const validatedBody = parsed.data;

        const existingUser = await UserModel.findOne(
            { email: validatedBody.email },
            { name: 1, email: 1, role: 1, password: 1 }
        );

        if (!existingUser) {
            res.status(404).json({
                message: `No user found with email '${validatedBody.email}'`,
            });
            return;
        }

        const isPasswordCorrect = await argon2.verify(
            existingUser.password,
            validatedBody.password
        );

        if (!isPasswordCorrect) {
            res.status(401).json({
                message: "Invalid password or email",
            });
            return;
        }

        const accessToken = jwtService.generateAccessToken({
            name: existingUser.name,
            email: existingUser.email,
            role: existingUser.role,
        });

        const refreshToken = jwtService.generateRefreshToken({
            name: existingUser.name,
            email: existingUser.email,
            role: existingUser.role,
        });

        const { password: _password, ...userWithoutPassword } =
            existingUser.toObject();

        res.status(200).json({
            user: userWithoutPassword,
            token: {
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        next(error);
    }
};

export default {
    registerUser,
    loginUser,
};
