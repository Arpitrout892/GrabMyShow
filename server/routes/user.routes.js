import express from "express";
import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import Show from "../models/Show.js";
import Booking from "../models/Booking.js";
import { syncUser } from "../controllers/user.controller.js";
import { requireAdmin } from "../services/session.js";
import adminRoutes from "./admin.routes.js";
import { getTheatreLayout } from "../../client/src/data/theatreLayouts.js";

const router = express.Router();
router.put("/me", syncUser);
router.use("/admin", requireAdmin, adminRoutes);

router.put("/wishlist/:id", async (req, res) => {
  const movieId = Number(req.params.id);
  const { title, poster } = req.body || {};
  if (!Number.isSafeInteger(movieId) || movieId < 1 || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ message: "Invalid movie." });
  }
  const item = {
    movieId, title: title.slice(0, 250),
    poster: typeof poster === "string" && /^\/[\w.-]+$/.test(poster) ? poster : "",
  };
  await User.updateOne({ clerkId: req.clerkId, "wishlist.movieId": { $ne: movieId } },
    { $push: { wishlist: item } });
  const user = await User.findOne({ clerkId: req.clerkId });
  res.json(user.wishlist);
});

router.delete("/wishlist/:id", async (req, res) => {
  const user = await User.findOneAndUpdate({ clerkId: req.clerkId },
    { $pull: { wishlist: { movieId: Number(req.params.id) } } }, { returnDocument: "after" });
  res.json(user.wishlist);
});

router.get("/bookings", async (req, res) => {
  res.json(await Booking.find({ clerkId: req.clerkId }).sort({ createdAt: -1 }).select("-clerkId"));
});

router.get("/bookings/:id", async (req, res) => {
  const ticket = await Booking.findOne({ clerkId: req.clerkId, bookingId: req.params.id }).select("-clerkId");
  if (!ticket) return res.status(404).json({ message: "Ticket unavailable." });
  res.json(ticket);
});

router.post("/bookings", async (req, res) => {
  const { showId, date, selectedSeats, movie, poster, language, format } = req.body || {};
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
  if (typeof showId !== "string" || !/^[\da-f]{24}$/i.test(showId) ||
      typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
      date < today || Date.parse(date) - Date.parse(today) > 6 * 86400000 ||
      !Array.isArray(selectedSeats) || !selectedSeats.length || selectedSeats.length > 10 ||
      new Set(selectedSeats).size !== selectedSeats.length ||
      typeof movie !== "string" || !movie.trim() ||
      !["Hindi", "English"].includes(language) || !["2D", "IMAX", "3D"].includes(format)) {
    return res.status(400).json({ message: "Check the date and seat selection." });
  }
  const show = await Show.findOne({ _id: showId, isActive: true }).populate("theatre");
  if (!show?.theatre) return res.status(404).json({ message: "Show unavailable." });
  const layout = getTheatreLayout(show.theatre.name, show.totalSeats, show.ticketPrice);
  const prices = new Map();
  for (const section of layout.sections) {
    for (const { row, seats } of section.rows) {
      for (let i = 1; i <= seats; i++) prices.set(row + i, section.price);
    }
  }
  if (selectedSeats.some(id => !prices.has(id) || show.bookedSeats.includes(id))) {
    return res.status(409).json({ message: "Seat unavailable. Please select again." });
  }
  const booking = await Booking.create({
    clerkId: req.clerkId, bookingId: "GMS-" + randomUUID(), paymentId: "DEMO-" + randomUUID(),
    movieId: show.movieId, movie: movie.slice(0, 250), showId, date, selectedSeats, language, format,
    poster: typeof poster === "string" && poster.startsWith("https://image.tmdb.org/t/p/") ? poster.slice(0, 400) : "",
    theatre: show.theatre.name, time: show.showTime, screen: show.screen,
    totalPrice: selectedSeats.reduce((sum, seat) => sum + prices.get(seat), 0),
  });
  res.status(201).json(booking);
});

export default router;
