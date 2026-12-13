import express from "express";
import helmet from "helmet";
import cors from "cors";

// router
import router from "./routes/index.js";

// services
import { configService } from "./service/config/index.js";
import { mongoService } from "./service/mongoService.js";

// seed
import { seedEventsIfEmpty } from "./seed/events.seed.js";

// middlewares
import { requestIdMiddleware } from "./middleware/requestId.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());
app.use(requestIdMiddleware);
app.use(cors({
    origin: '*'
}));
app.use(helmet());

// register routes
app.use('/api/v1', router);

// error handling
app.use(errorMiddleware);

const port = configService.get('PORT');

const bootstrap = async () => {
    // database
    try {
        await mongoService.establishConnection();

        // Seed sample events only when the collection is empty.
        // Set SEED_EVENTS=false to skip it entirely.
        if (process.env.SEED_EVENTS !== "false") {
            await seedEventsIfEmpty();
        }
    } catch (error) {
        // Keep serving so the API can report the problem instead of dying.
        console.error("Database bootstrap failed", error);
    }

    app.listen(port, () => {
        console.info(`Server started running... ${port}`);
    });
};

void bootstrap();

// graceful shutdown
process.addListener('SIGINT', () => {
    console.info(`Graceful shutdown triggered....`);
});