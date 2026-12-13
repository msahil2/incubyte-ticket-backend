
import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import { authRouterInfo } from "../src/routes/auth/route.js";
import { bookingRouteInfo } from "../src/routes/booking/route.js";
import { errorMiddleware } from "../src/middleware/error.middleware.js";

import UserModel from "../src/models/user.model.js";
import EventModel from "../src/models/event.model.js";
import BookingModel from "../src/models/booking.model.js";

import { EVENT_CATEGORIES } from "../src/types/constant.js";

describe("Booking Cancellation API Integration Tests", () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Express;

    let accessToken: string;
    let userId: string;
    let eventId: string;
    let bookingId: string;

    const testUser = {
        name: "Sahil Mehdi",
        email: "sahil.test@example.com",
        password: "Password@123",
        role: "user",
    };

    const registerUser = async (user = testUser) => {
        const response = await request(app)
            .post("/api/v1/auth/register")
            .send(user);

        expect(response.status).toBe(201);

        return {
            token: response.body.token.accessToken,
            id: response.body.user._id,
        };
    };

    const createEvent = async (dateTime: Date) => {
        const event = await EventModel.create({
            code: `EVT${new mongoose.Types.ObjectId().toString().slice(-6).toUpperCase()}`,
            name: "Test Event",
            venue: "Jamia Millia Islamia",
            category: EVENT_CATEGORIES[0],
            dateTime,
            ticketPrice: 1500,
            seatsAvailable: 100,
            totalSeats: 100,
        });

        return event;
    };

    const createBooking = async (
        user: string,
        event: string,
        tickets = 2
    ) => {
        const booking = await BookingModel.create({
            user,
            event,
            tickets,
            ticketPriceAtBooking: 1500,
            totalPrice: tickets * 1500,
            bookedAt: new Date(),
            status: "confirmed",
        });

        await EventModel.findByIdAndUpdate(event, {
            $inc: {
                seatsAvailable: -tickets,
            },
        });

        return booking;
    };

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();

        await mongoose.connect(mongoServer.getUri());

        await UserModel.init();
        await EventModel.init();
        await BookingModel.init();

        app = express();
        app.use(express.json());

        app.use(
            `/api/v1${authRouterInfo.path}`,
            authRouterInfo.route
        );

        app.use(
            `/api/v1${bookingRouteInfo.path}`,
            bookingRouteInfo.route
        );

        app.use(errorMiddleware);
    });

    beforeEach(async () => {
        await UserModel.deleteMany({});
        await EventModel.deleteMany({});
        await BookingModel.deleteMany({});

        const user = await registerUser();

        accessToken = user.token;
        userId = user.id;

        const event = await createEvent(
            new Date("2027-01-15T10:00:00.000Z")
        );

        eventId = event._id.toString();

        const booking = await createBooking(userId, eventId, 2);

        bookingId = booking._id.toString();
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    describe("POST /api/v1/bookings/:id/cancel", () => {
        it("should cancel a booking successfully", async () => {
            const response = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);

            const booking = await BookingModel.findById(bookingId);

            expect(booking).not.toBeNull();
            expect(booking?.status).toBe("cancelled");
            expect(booking?.cancelledAt).toBeDefined();
        });

        it("should return cancelled tickets to event seatsAvailable", async () => {
            const response = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(200);

            const event = await EventModel.findById(eventId);

            expect(event?.seatsAvailable).toBe(100);
        });

        it("should reject cancellation by another user", async () => {
            const anotherUser = await registerUser({
                name: "Another User",
                email: "another.test@example.com",
                password: "Password@123",
                role: "user",
            });

            const eventBefore = await EventModel.findById(eventId);
            const seatsBefore = eventBefore?.seatsAvailable;

            const response = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${anotherUser.token}`);

            expect(response.status).toBe(403);

            const booking = await BookingModel.findById(bookingId);
            const event = await EventModel.findById(eventId);

            expect(booking?.status).toBe("confirmed");
            expect(event?.seatsAvailable).toBe(seatsBefore);
        });

        it("should reject cancellation after the event has started", async () => {
            const startedEvent = await createEvent(
                new Date("2026-12-01T10:00:00.000Z")
            );

            const startedBooking = await createBooking(
                userId,
                startedEvent._id.toString(),
                2
            );

            const response = await request(app)
                .post(
                    `/api/v1/bookings/${startedBooking._id}/cancel`
                )
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(409);

            const booking = await BookingModel.findById(
                startedBooking._id
            );

            expect(booking?.status).toBe("confirmed");
        });

        it("should reject cancelling the same booking twice", async () => {
            const firstResponse = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(firstResponse.status).toBe(200);

            const secondResponse = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(secondResponse.status).toBe(409);
        });

        it("should return 404 when booking does not exist", async () => {
            const nonExistingId =
                new mongoose.Types.ObjectId().toString();

            const response = await request(app)
                .post(`/api/v1/bookings/${nonExistingId}/cancel`)
                .set("Authorization", `Bearer ${accessToken}`);

            expect(response.status).toBe(404);
        });

        it("should reject cancellation without authentication", async () => {
            const response = await request(app)
                .post(`/api/v1/bookings/${bookingId}/cancel`);

            expect([401, 403]).toContain(response.status);
        });
    });
});
