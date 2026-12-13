import mongoose from "mongoose";
import { type CreateEventSchema as Event } from "../domains/events/schema.js";
import { EVENT_CATEGORIES } from "../types/constant.js";

const schema = new mongoose.Schema<Event>({
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: EVENT_CATEGORIES },
    dateTime: { type: Date, required: true, index: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    seatsAvailable: {
        type: Number, required: true, min: 0,
        validate: { validator: Number.isInteger, message: 'must be a whole number' }
    },
    totalSeats: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
}, { timestamps: true });

schema.index({ category: 1, dateTime: 1 });

const model = mongoose.model("event", schema);
export default model;