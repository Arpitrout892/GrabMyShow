import mongoose from "mongoose";

const schema = new mongoose.Schema({
  clerkId: { type: String, required: true, index: true },
  bookingId: { type: String, unique: true },
  paymentId: String,
  showId: { type: mongoose.Schema.Types.ObjectId, required: true },
  movieId: Number, movie: String, poster: String, theatre: String, screen: Number,
  date: String, time: String, language: String, format: String,
  selectedSeats: [String], totalPrice: Number,
  paymentMode: { type: String, default: "demo" },
}, { timestamps: true });

// Each seat is unique for this performance, even with concurrent checkouts.
schema.index({ showId: 1, date: 1, selectedSeats: 1 }, { unique: true });
export default mongoose.model("Booking", schema);
