import { z } from "zod";

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),

  email: z
    .email()
    .trim()
    .toLowerCase(),

  password: z.string().min(1, "Password is required"),

  role: z.enum(["user", "admin"]).default("user"),
});
export type CreateUserSchema = z.infer<typeof createUserSchema>;

export const readUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum(["user", "admin"]).default("user"),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ReadUserSchema = z.infer<typeof readUserSchema>;

export const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name cannot exceed 80 characters")
      .optional(),

    email: z
      .email()
      .trim()
      .toLowerCase()
      .optional(),

    role: z.enum(["user", "admin"]).optional(),
  })
  .strict();
  export type UpdateUserSchema = z.infer<typeof updateUserSchema>;

  export type UserJwtPayload = Omit<CreateUserSchema, 'password'>;