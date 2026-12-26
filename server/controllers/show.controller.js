import Show from "../models/Show.js";
import Theatre from "../models/Theatre.js";
import Booking from "../models/Booking.js";
import { getNowPlayingMovies } from "../services/tmdb.service.js";

export const getShowsByMovie = async (req, res) => {
  try {
    const movieId = Number(req.params.movieId);
    if (Number.isNaN(movieId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid movie ID",
      });
    }

    const shows = await Show.find({
      movieId,
      isActive: true,
    }).populate("theatre").lean();
    if (typeof req.query.date === "string") {
      const bookings = await Booking.find({
        showId: { $in: shows.map(show => show._id) }, date: req.query.date,
      }).select("showId selectedSeats").lean();
      const byId = new Map(shows.map(show => [String(show._id), show]));
      for (const booking of bookings) {
        byId.get(String(booking.showId)).bookedSeats.push(...booking.selectedSeats);
      }
    }

    res.status(200).json({
      success: true,
      shows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch shows",
    });
  }
};

// Concurrent booking pages should share one sync, including React StrictMode retries.
let pendingSync;

async function createMissingShows() {
  const movies = await getNowPlayingMovies();
  const theatres = await Theatre.find();

  if (!theatres.length) throw new Error("No theatres found. Seed theatres first.");

  let created = 0;

  for (const movie of movies) {
    const exists = await Show.exists({ movieId: movie.id });
    if (exists) continue;

    const defaultTimes = ["10:00 AM", "2:00 PM", "6:00 PM"];

    const docs = theatres.flatMap((theatre) =>
      defaultTimes.map((time) => ({
        movieId: movie.id,
        theatre: theatre._id,
        screen: 1,
        showDate: new Date(),
        showTime: time,
        ticketPrice: 220,
        isActive: true,
      }))
    );

    await Show.insertMany(docs);
    created += docs.length;
  }

  return created;
}

export const syncNowPlayingShows = async (req, res) => {
  try {
    pendingSync ??= createMissingShows().finally(() => { pendingSync = undefined; });
    const created = await pendingSync;
    res.status(200).json({
      success: true,
      message: "Now Playing shows synced successfully.",
      created,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to sync now playing shows.",
    });
  }
};
