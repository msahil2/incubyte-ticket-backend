import { z } from "zod";

export const loginDto = z.object({
    email: z.email().min(1),
    password: z.string().min(1)
});
