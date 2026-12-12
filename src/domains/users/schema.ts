import { z } from "zod";

const passwordSchema = z.string().min(1).max(15);
const emailSchema = z.email().min(1);

export const User = z.object({
    id: z.any(),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: emailSchema,
    password: passwordSchema,
});
export type User = z.infer<typeof User>;


export const createUser = z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: emailSchema,
    password: passwordSchema,
});
export type CreateUser = z.infer<typeof createUser>;