import { z } from "zod";

export const configSchema = z.object({
    APP_ENV: z.enum(["local", "dev", "prod"]),
    PORT: z.string().min(4),
    MONGO_URI: z.string().min(1),
    ACCESS_TOKEN_SECRET: z.string().min(1),
    REFRESH_TOKEN_SECRET: z.string().min(1)
});

export type ValidatedConfig = z.infer<typeof configSchema>;
