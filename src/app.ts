import express, { Express } from "express";
import { userRouter } from "./routers/user.router.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { routeNotFound } from "./middlewares/route-not-found.js";
import { eventTypeRouter } from "./routers/event-type.router.js";
import { publicEventRouter } from "./routers/public-event.router.js";
import { availabilityRouter } from "./routers/availability.router.js";
import { bookingRouter } from "./routers/booking.router.js";
import { googleIntegrationRouter } from "./routers/google.router.js";
import { authRouter } from "./routers/auth.router.js";
import cookieParser from "cookie-parser";
const app: Express = express();

app.use(cookieParser());
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded());
app.get("/health", (_req, res) => {
  console.log("Exceuted health route");
  res.json({
    status: "ok!",
    timestamp: new Date().toISOString(),
  });
});
app.use("/api/users", userRouter);
app.use('/api/availability', availabilityRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/event-types', eventTypeRouter);
app.use('/api/public', publicEventRouter);
app.use('/api/auth',authRouter);
app.use('/api/integrations/google', googleIntegrationRouter);

//error handlers
app.use(routeNotFound);
app.use(errorHandler);
export { app };
