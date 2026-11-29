import express, { type Request, type Response } from 'express';

const app = express();

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success:true,
        message: "EventHive server is running!!",
        data: null
    });

});

app.post("/api/v1/user", (req, res) => {
    const body = req.body;
    res.status(200).json({
        success:true,
        message: "User created successfully!!",
        data: body
    });
})

export default app;