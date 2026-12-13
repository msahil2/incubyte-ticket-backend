
import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import { eventRouteInfo } from "../src/routes/event/route.js";
import { authRouterInfo } from "../src/routes/auth/route.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";

import EventModel from "../src/models/event.model.js";
import UserModel from "../src/models/user.model.js";
import { EVENT_CATEGORIES } from "../src/types/constant.js";

describe("Events API Integration Tests", () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Express;
    let accessToken: string;

    const testUser = {
        name: "Sahil Mehdi",
        email: "sahil.test@example.com",
        password: "Password@123",
        role: "user",
    };

    const createTestEvent = (overrides = {}) => ({
        code: `EVT${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`,
        name: "Test Event",
        venue: "Jamia Millia Islamia",
        category: EVENT_CATEGORIES[0],
        dateTime: new Date("2027-01-15T10:00:00.000Z"),
        ticketPrice: 500,
        seatsAvailable: 100,
        totalSeats: 100,
        ...overrides,
    });

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();

        await mongoose.connect(mongoServer.getUri());

        await UserModel.init();
        await EventModel.init();

        app = express();
        app.use(express.json());

        app.use(
            `/api/v1${authRouterInfo.path}`,
            authRouterInfo.route
        );

        app.use(
            `/api/v1${eventRouteInfo.path}`,
            eventRouteInfo.route
        );

        app.use(errorMiddleware);
    });

    beforeEach(async () => {
        await UserModel.deleteMany({});
        await EventModel.deleteMany({});

        const registerResponse = await request(app)
            .post("/api/v1/auth/register")
            .send(testUser);

        expect(registerResponse.status).toBe(201);

        accessToken = registerResponse.body.token.accessToken;
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    describe("GET /api/v1/events", () => {
        it("should return events from the database", async () => {
            const event1 = await EventModel.create(
                createTestEvent({
                    name: "Tech Conference",
                    code: "TECH001",
                })
            );

            const event2 = await EventModel.create(
                createTestEvent({
                    name: "Developer Meetup",
                    code: "DEV001",
                })
            );

            const response = await request(app)
                .get("/api/v1/events")
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);

            expect(response.body.data).toHaveLength(2);

            const returnedIds = response.body.data.map(
                (event: { _id: string }) => event._id
            );

            expect(returnedIds).toContain(event1._id.toString());
            expect(returnedIds).toContain(event2._id.toString());

            expect(response.body.total).toBe(2);
        });

        it("should return an empty array when no events exist", async () => {
            const response = await request(app)
                .get("/api/v1/events")
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);
            expect(response.body.data).toEqual([]);
            expect(response.body.total).toBe(0);
        });

        it("should support pagination", async () => {
            await EventModel.create(
                createTestEvent({ code: "PAGE001" })
            );

            await EventModel.create(
                createTestEvent({ code: "PAGE002" })
            );

            await EventModel.create(
                createTestEvent({ code: "PAGE003" })
            );

            const response = await request(app)
                .get("/api/v1/events?page=1&limit=2")
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);
            expect(response.body.data).toHaveLength(2);
            expect(response.body.page).toBe(1);
            expect(response.body.limit).toBe(2);
            expect(response.body.total).toBe(3);
        });

        it("should reject unauthenticated requests", async () => {
            const response = await request(app)
                .get("/api/v1/events");

            expect(response.status).toBe(403);
        });
    });

    describe("GET /api/v1/events/search", () => {
        it("should return matching events", async () => {
            await EventModel.create(
                createTestEvent({
                    code: "SEARCH01",
                    name: "React Developer Conference",
                })
            );

            await EventModel.create(
                createTestEvent({
                    code: "SEARCH02",
                    name: "Java Workshop",
                })
            );

            const response = await request(app)
                .get("/api/v1/events/search?search=React")
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);

            expect(response.body.data).toHaveLength(1);

            expect(response.body.data[0].name).toBe(
                "React Developer Conference"
            );
        });

        it("should return an empty array when no event matches", async () => {
            await EventModel.create(
                createTestEvent({
                    code: "SEARCH03",
                    name: "Java Workshop",
                })
            );

            const response = await request(app)
                .get("/api/v1/events/search?search=Python")
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);
            expect(response.body.data).toEqual([]);
        });

        it("should reject unauthenticated requests", async () => {
            const response = await request(app)
                .get("/api/v1/events/search?search=React");

            expect(response.status).toBe(403);
        });
    });

    describe("PUT /api/v1/events/:id", () => {
        it("should update an existing event in the database", async () => {
            const event = await EventModel.create(
                createTestEvent({
                    code: "UPDATE01",
                    name: "Original Event",
                    venue: "Original Venue",
                    ticketPrice: 500,
                })
            );

            const response = await request(app)
                .put(`/api/v1/events/${event._id}`)
                .set("Authorization", `Bearer ${accessToken}`)
                .send({
                    name: "Updated Event",
                    venue: "Updated Venue",
                    ticketPrice: 750,
                });

            expect(response.status).toBe(200);

            const updatedEvent = await EventModel.findById(event._id);

            expect(updatedEvent).not.toBeNull();
            expect(updatedEvent?.name).toBe("Updated Event");
            expect(updatedEvent?.venue).toBe("Updated Venue");
            expect(updatedEvent?.ticketPrice).toBe(750);
        });

        it("should reject unauthenticated update requests", async () => {
            const event = await EventModel.create(
                createTestEvent({
                    code: "UPDATE02",
                })
            );

            const response = await request(app)
                .put(`/api/v1/events/${event._id}`)
                .send({
                    name: "Updated Event",
                });

            expect(response.status).toBe(403);
        });
    });

    describe("DELETE /api/v1/events/:id", () => {
        it("should delete an event from the database", async () => {
            const event = await EventModel.create(
                createTestEvent({
                    code: "DELETE01",
                })
            );

            const response = await request(app)
                .delete(`/api/v1/events/${event._id}`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(204);

            const deletedEvent = await EventModel.findById(event._id);

            expect(deletedEvent).toBeNull();
        });

        it("should reject unauthenticated delete requests", async () => {
            const event = await EventModel.create(
                createTestEvent({
                    code: "DELETE02",
                })
            );

            const response = await request(app)
                .delete(`/api/v1/events/${event._id}`);

            expect(response.status).toBe(403);
        });
    });

    describe("Event Model Validation", () => {
        it("should reject duplicate event codes", async () => {
            await EventModel.create(
                createTestEvent({
                    code: "DUPLICATE01",
                })
            );

            await expect(
                EventModel.create(
                    createTestEvent({
                        code: "DUPLICATE01",
                    })
                )
            ).rejects.toMatchObject({
                code: 11000,
            });
        });

        it("should reject negative ticket prices", async () => {
            await expect(
                EventModel.create(
                    createTestEvent({
                        code: "INVALID01",
                        ticketPrice: -100,
                    })
                )
            ).rejects.toThrow();
        });

        it("should reject negative available seats", async () => {
            await expect(
                EventModel.create(
                    createTestEvent({
                        code: "INVALID02",
                        seatsAvailable: -10,
                    })
                )
            ).rejects.toThrow();
        });
    });
});
