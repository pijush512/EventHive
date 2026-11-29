import express, { type Request, type Response } from 'express';
import { globalErrorHandler, notFoundHandler } from './middleware/error.middleware';
import authRoutes from "./modules/auth/auth.route";
import eventRoute from "./modules/events/event.route";

const app = express();

app.use(express.json());




app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success:true,
        message: "EventHive server is running!!",
        data: null
    });

});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoute);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;