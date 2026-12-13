import express from "express";
import helmet from "helmet";
import cors from "cors";

// router
import router from "./routes/index.js";

// services
import { configService } from "./service/config/index.js";
import { mongoService } from "./service/mongoService.js";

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

// database
(async () => await mongoService.establishConnection())();

// register routes
app.use('/api/v1', router);

// error handling
app.use(errorMiddleware);

const port = configService.get('PORT');
app.listen(port, () => {
    console.info(`Server started running... ${port}`);
});

// graceful shutdown
process.addListener('SIGINT', () => {
    console.info(`Graceful shutdown triggered....`);
});