import { configSchema, type ValidatedConfig } from "./schema.js";

export class ConfigService {
    private config: ValidatedConfig;
    private static instance: ConfigService | null = null;

    private constructor() {
        try {
            this.config = configSchema.parse(process.env);
        } catch (error) {
            throw error;
        }
    }

    public static getInstance() {
        if (!ConfigService.instance) {
            ConfigService.instance = new ConfigService();
        }
        return ConfigService.instance;
    }

    public get(key: keyof ValidatedConfig) {
        return this.config[key];
    }
}

export const configService = ConfigService.getInstance();