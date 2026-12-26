import express from "express";
import { searchMovies } from "../services/tmdb.service.js";

import {
    nowPlayingMovies,
    popularMovies,
    upcomingMovies,
    topRatedMovies,
    movieDetails,
    movieGenres,
    indianMovies,
} from "../controllers/movie.controller.js";

const router = express.Router();
router.param("id", (req, res, next, id) => {
    if (!/^[1-9]\d{0,9}$/.test(id)) return res.sendStatus(400);
    next();
});
router.get("/search", async (req, res) => {
    const query = req.query.query;
    if (typeof query !== "string" || !query.trim() || query.length > 200) return res.sendStatus(400);
    const { results } = await searchMovies(query.trim());
    res.json({ results });
});

router.get("/now-playing", nowPlayingMovies);
router.get("/popular", popularMovies);
router.get("/upcoming", upcomingMovies);
router.get("/top-rated", topRatedMovies);
router.get("/genres", movieGenres);
router.get("/indian", indianMovies);
router.get("/:id", movieDetails);

export default router;
