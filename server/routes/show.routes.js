import express from "express";
import {
  getShowsByMovie,
} from "../controllers/show.controller.js";

const router = express.Router();


// Get all active shows for a movie (TMDB movie ID)
router.get("/:movieId", getShowsByMovie);

export default router;
