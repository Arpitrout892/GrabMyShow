import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUpcomingMovies } from "../../api/movie.api";
import { TMDB_IMAGE_URL } from "../../constants/api";
import "./Upcoming.css";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export default function Upcoming() {
  const [movies, setMovies] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    getUpcomingMovies()
      .then(data => { if (active) setMovies(data); })
      .catch(() => { if (active) setMovies(false); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <section className="upcoming-page">
      <h1>Upcoming Movies</h1>
      {movies === null && <p role="status">Loading upcoming releases…</p>}
      {movies === false && (
        <p role="alert">
          Couldn’t load upcoming movies.{" "}
          <button onClick={() => { setMovies(null); setAttempt(n => n + 1); }}>Try again</button>
        </p>
      )}
      {movies?.length === 0 && <p>No upcoming releases listed yet.</p>}
      <div className="upcoming-grid">
        {movies && movies.map(movie => (
          <Link key={movie.id} to={`/movie/${movie.id}`}>
            <div className="upcoming-poster">
              {movie.poster_path
                ? <img loading="lazy" src={`${TMDB_IMAGE_URL}/w500${movie.poster_path}`} alt="" />
                : <span>Poster coming soon</span>}
            </div>
            <time dateTime={movie.release_date}>{dateFormat.format(new Date(movie.release_date))}</time>
            <h2>{movie.title}</h2>
          </Link>
        ))}
      </div>
    </section>
  );
}
