import express, { type Express } from "express";
import { auditAdminChanges } from "./middlewares/auditAdminChanges.ts";
import cors from "cors";
import cookieParser from "cookie-parser";
import {
  initializeLogFile,
  logRequestsMiddleware,
} from "./middlewares/logRequests.ts";

import ProductsRouter from "./routes/products.route.ts";
import AdminRouter from "./routes/admin.route.ts";
import AuthRouter from "./routes/auth.route.ts";
import OrdersRouter from "./routes/orders.route.ts";
import CartRouter from "./routes/cart.route.ts";
import CheckoutRouter from "./routes/checkout.route.ts";

import { initializeGenerators } from "./models/ProductCodeGenerator.ts";
import { UPLOADS_ROOT } from "./models/ProductImage.ts";
import { errorHandler, notFoundHandler } from "./errors/handleError.ts";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set");
  process.exit(1);
}

const app: Express = express();

const port = Number(process.env.PORT) || 8000;

// origin is set to frontend dev server
// in future deployments, this should be set to the actual frontend domain
const corsOptions = {
  origin: `http://localhost:3000`,
  credentials: true, // the session travels in a cookie
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

// wiring middlewares
app.use(logRequestsMiddleware);
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(auditAdminChanges);
app.use("/uploads", express.static(UPLOADS_ROOT));

// wiring routes
app.use("/api/v1/auth", AuthRouter);
app.use("/api/v1/products", ProductsRouter);
app.use("/api/v1/admin", AdminRouter);
app.use("/api/v1/orders", OrdersRouter);
app.use("/api/v1/cart", CartRouter);
app.use("/api/v1/checkout", CheckoutRouter);

// unknown routes, malformed JSON, upload errors and anything not caught in
// a controller
app.use(notFoundHandler);
app.use(errorHandler);

// this generator is for product codes
await initializeGenerators();
// initialize the log file
await initializeLogFile();

try {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
} catch (error) {
  console.error("Error starting the server:", error);
  process.exit(1);
}
