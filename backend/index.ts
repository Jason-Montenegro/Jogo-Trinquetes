import express, { type Express, type Request, type Response } from "express";
import cors from "cors";

const app: Express = express();

const port = Number(process.env.PORT) || 8000;

const corsOptions = {
  origin: `localhost:${port}`,
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// wiring middlewares
app.use(cors(corsOptions));
app.use(express.json());

try {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
} catch (error) {
  console.error("Error starting the server:", error);
  process.exit(1);
}
