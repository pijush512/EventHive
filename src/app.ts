import express from 'express';

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        success:true,
        message: "EventHive server is running!!",
        data: null
    });

});

// app.post("/api/v1/user", (req, res) => {

// })

export default app;