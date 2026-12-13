import mongoose, { Types } from "mongoose";

interface Booking {
    user: Types.ObjectId;
    event: Types.ObjectId;
    tickets: number;
    ticketPriceAtBooking: number;
    totalPrice: number;
    bookedAt: Date;
    status: "confirmed" | "cancelled";
    cancelledAt?: Date;
}

const schema = new mongoose.Schema<Booking>({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        // Must match the name used in `mongoose.model(...)` (see user.model.ts).
        ref: "user",
        required: true,
        index: true,
    },

    event: {
        type: mongoose.Schema.Types.ObjectId,
        // Must match the name used in `mongoose.model(...)` (see event.model.ts).
        ref: "event",
        required: true,
        index: true,
    },

    tickets: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: "must be a whole number",
        },
    },

    ticketPriceAtBooking: {
        type: Number,
        required: true,
        min: 0,
    },

    totalPrice: {
        type: Number,
        required: true,
        min: 0,
    },

    bookedAt: {
        type: Date,
        default: Date.now,
        required: true,
    },

    status: {
        type: String,
        enum: ["confirmed", "cancelled"],
        default: "confirmed",
        required: true,
    },

    cancelledAt: {
        type: Date,
    },
});

schema.index({ user: 1, bookedAt: -1 });
schema.index({ event: 1, status: 1 });

const model = mongoose.model("booking", schema);
export default model;