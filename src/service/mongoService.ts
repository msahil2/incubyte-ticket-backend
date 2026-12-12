import mongoose from "mongoose";

// service 
import  { configService, type ConfigService } from "./config/index.js";

export class MongoService {
    private static instance: MongoService | null;

    private constructor(private readonly configService: ConfigService) {}

    public static getInstance(configService: ConfigService) {
        if (!MongoService.instance) {
            MongoService.instance = new MongoService(configService);
        }
        return MongoService.instance;
    }

    public async establishConnection() {
        const uri = this.configService.get("MONGO_URI");
        try {
            await mongoose.connect(uri);
            console.info(`Connected with mongodb successfully...`);
        } catch (error) {
            console.error(error);
            throw error;
        }
    }
}

export const mongoService = MongoService.getInstance(configService);