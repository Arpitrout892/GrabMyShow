import express from "express";
import User from "../models/User.js";
import Theatre from "../models/Theatre.js";
import Show from "../models/Show.js";
import Booking from "../models/Booking.js";
import Contact from "../models/Contact.js";

const router = express.Router();

router.get("/messages", async (req, res) => {
  const page = Math.max(0, Number.parseInt(req.query.page, 10) || 0);
  const messages = await Contact.find().sort({ _id: -1 }).skip(page * 10).limit(11).lean();
  res.json({ messages: messages.slice(0, 10), more: messages.length > 10 });
});

router.get("/", async (req, res) => {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(today) - (6 - i) * 86400000).toISOString().slice(0, 10));
  const [users, theatres, counts, [stats]] = await Promise.all([
    User.countDocuments(),
    Theatre.find().select("name city").sort({ city: 1, name: 1 }).lean(),
    Show.aggregate([{ $group: {
      _id: "$theatre", total: { $sum: 1 }, active: { $sum: { $cond: ["$isActive", 1, 0] } },
    } }]),
    Booking.aggregate([{ $facet: {
      totals: [{ $group: {
        _id: null, bookings: { $sum: 1 }, seats: { $sum: { $size: "$selectedSeats" } },
        value: { $sum: "$totalPrice" },
      } }],
      daily: [
        { $match: { createdAt: { $gte: new Date(days[0] + "T00:00:00+05:30") } } },
        { $group: {
          _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } },
          count: { $sum: 1 },
        } },
      ],
      popular: [
        { $group: { _id: "$movieId", title: { $first: "$movie" }, seats: { $sum: { $size: "$selectedSeats" } } } },
        { $sort: { seats: -1, _id: 1 } }, { $limit: 5 },
      ],
    } }]),
  ]);
  const { bookings = 0, seats = 0, value = 0 } = stats.totals[0] || {};
  res.json({
    users, bookings, seats, value, popular: stats.popular,
    shows: counts.reduce((sum, row) => sum + row.active, 0),
    daily: days.map(date => ({ date, count: stats.daily.find(d => d._id === date)?.count || 0 })),
    theatres: theatres.map(theatre => {
      const count = counts.find(c => theatre._id.equals(c._id));
      return { ...theatre, total: count?.total || 0, active: count?.active || 0 };
    }),
  });
});

router.get("/theatres/:id/shows", async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.sendStatus(400);
  res.json(await Show.find({ theatre: req.params.id })
    .select("movieId screen showTime isActive totalSeats").sort({ movieId: 1, screen: 1, _id: 1 }));
});

router.patch("/shows/:id", async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id) || typeof req.body?.isActive !== "boolean") {
    return res.status(400).json({ message: "Invalid show status." });
  }
  const show = await Show.findByIdAndUpdate(req.params.id, { $set: { isActive: req.body.isActive } },
    { returnDocument: "after" }).select("isActive");
  if (!show) return res.status(404).json({ message: "Show no longer exists." });
  res.json(show);
});

export default router;
