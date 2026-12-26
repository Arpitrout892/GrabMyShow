import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/db.js";
import userRoutes from "./routes/user.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import { sessionGuard } from "./services/session.js";
import { clerkWebhook } from "./controllers/user.controller.js";
import Booking from "./models/Booking.js";
import User from "./models/User.js";
import movieRoutes from "./routes/movie.routes.js";

import showRoutes from "./routes/show.routes.js";
import theatreRoutes from "./routes/theatre.routes.js";


const app = express();

app.use(cors());

// Parse JSON for API requests
app.post("/api/users/webhook", express.raw({ type: "application/json" }), clerkWebhook);
app.use(express.json());

// Routes
app.use("/api/movies", movieRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/theatres", theatreRoutes);
app.use("/api/users", sessionGuard(process.env.CLERK_ISSUER), userRoutes);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    const message = error.keyPattern?.showId ? "Seat already booked. Please select again." : "Account already exists. Please refresh.";
    return res.status(409).json({ message });
  }
  console.error("API error", error.name, error.code);
  res.status(500).json({ message: "Could not complete the request. Please try again." });
});

await connectDB();
await Promise.all([User.init(), Booking.init()]);

app.get("/", (req, res) => {
    res.send("GrabMyShow Backend Running 🚀");
});

const PORT = process.env.PORT || 5000;


app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
