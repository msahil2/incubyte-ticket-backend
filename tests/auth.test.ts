import request from "supertest";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import * as argon2 from "argon2";

import { authRouterInfo } from "../src/routes/auth/route.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";
import UserModel from "../src/models/user.model.js";

describe("Auth API Integration Tests", () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Express;

    const validUser = {
        name: "Sahil Mehdi",
        email: "sahil.test@example.com",
        password: "Password@123",
        role: "user",
    };

    const registerEndpoint = "/api/v1/auth/register";
    const loginEndpoint = "/api/v1/auth/login";

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
        await UserModel.init();

        app = express();
        app.use(express.json());
        app.use(`/api/v1${authRouterInfo.path}`, authRouterInfo.route);
        app.use(errorMiddleware);
    }, 30000);

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        await UserModel.deleteMany({});
    });

    // =========================
    // REGISTER
    // =========================

    describe("POST /api/v1/auth/register", () => {
        it("should register a user with valid data", async () => {
            const response = await request(app)
                .post(registerEndpoint)
                .send(validUser);

            expect(response.status).toBe(201);
            expect(response.body).toMatchObject({
                user: {
                    name: validUser.name,
                    email: validUser.email,
                    role: validUser.role,
                },
                token: {
                    accessToken: expect.any(String),
                    refreshToken: expect.any(String),
                },
            });
            expect(response.body.user._id).toBeDefined();
            expect(response.body.user).not.toHaveProperty("password");
        });

        it("should reject an empty request body", async () => {
            const response = await request(app)
                .post(registerEndpoint)
                .send({});

            expect(response.status).toBe(400);
        });

        it("should reject an invalid email", async () => {
            const response = await request(app)
                .post(registerEndpoint)
                .send({
                    ...validUser,
                    email: "invalid-email",
                });

            expect(response.status).toBe(400);
        });

        it("should reject duplicate email registration", async () => {
            await request(app).post(registerEndpoint).send(validUser);

            const response = await request(app)
                .post(registerEndpoint)
                .send(validUser);

            expect(response.status).toBe(409);
        });

        it("should store the password as an Argon2 hash", async () => {
            await request(app).post(registerEndpoint).send(validUser);

            const user = await UserModel.findOne({
                email: validUser.email,
            }).select("+password");

            expect(user).not.toBeNull();
            expect(user!.password).not.toBe(validUser.password);

            const isPasswordValid = await argon2.verify(
                user!.password,
                validUser.password
            );
            expect(isPasswordValid).toBe(true);
        });

        it("should persist the registered user", async () => {
            await request(app).post(registerEndpoint).send(validUser);

            const user = await UserModel.findOne({
                email: validUser.email,
            });

            expect(user).not.toBeNull();
            expect(user!.email).toBe(validUser.email);
            expect(user!.name).toBe(validUser.name);
        });

        it("should return valid token strings", async () => {
            const response = await request(app)
                .post(registerEndpoint)
                .send(validUser);

            const { accessToken, refreshToken } = response.body.token;

            expect(typeof accessToken).toBe("string");
            expect(typeof refreshToken).toBe("string");
            expect(accessToken.length).toBeGreaterThan(0);
            expect(refreshToken.length).toBeGreaterThan(0);
            expect(accessToken).not.toBe(refreshToken);
        });
    });

    // =========================
    // LOGIN
    // =========================

    describe("POST /api/v1/auth/login", () => {
        beforeEach(async () => {
            await request(app).post(registerEndpoint).send(validUser);
        });

        it("should login with valid credentials", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({
                    email: validUser.email,
                    password: validUser.password,
                });

            expect(response.status).toBe(200);
            expect(response.body.user).toMatchObject({
                name: validUser.name,
                email: validUser.email,
                role: validUser.role,
            });
            expect(response.body.user).not.toHaveProperty("password");
            expect(response.body.token).toMatchObject({
                accessToken: expect.any(String),
                refreshToken: expect.any(String),
            });
        });

        it("should reject an unknown email", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({
                    email: "unknown@example.com",
                    password: validUser.password,
                });

            expect(response.status).toBe(404);
            expect(response.body.message).toContain("No user found");
        });

        it("should reject an incorrect password", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({
                    email: validUser.email,
                    password: "WrongPassword@123",
                });

            expect(response.status).toBe(401);
            expect(response.body.message).toBe("Invalid password or email");
        });

        it("should reject an empty request body", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({});

            expect(response.status).toBe(400);
        });

        it("should reject an invalid email", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({
                    email: "invalid-email",
                    password: validUser.password,
                });

            expect(response.status).toBe(400);
        });

        it("should not return the user's password", async () => {
            const response = await request(app)
                .post(loginEndpoint)
                .send({
                    email: validUser.email,
                    password: validUser.password,
                });

            expect(response.status).toBe(200);
            expect(response.body.user).not.toHaveProperty("password");
        });
    });
});
