import mongoose from "mongoose";
import { type CreateUserSchema as User } from "../domains/users/schema.js";

const schema = new mongoose.Schema<User>({
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
        type: String, required: true, unique: true, lowercase: true, trim: true,
        match: /^\S+@\S+\.\S+$/
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
}, { timestamps: true });

const model = mongoose.model("user", schema);
export default model;