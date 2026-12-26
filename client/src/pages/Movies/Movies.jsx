import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getIndianMovies, getNowPlayingMovies, getPopularMovies } from "../../api/movie.api";
import { TMDB_IMAGE_URL } from "../../constants/api";
import "../Upcoming/Upcoming.css";

const lists = {
  "now-showing": ["Now Showing", async () => (await getNowPlayingMovies()).filter(m => m.poster_path)],
  india: ["Popular in India", getIndianMovies],
  trending: ["Trending", async () => {
    const [popular, now] = await Promise.all([getPopularMovies(), getNowPlayingMovies()]);
    const showing = new Set(now.filter(m => m.poster_path).map(m => m.id));
    return popular.filter(m => !showing.has(m.id));
  }],
};

export default function Movies() {
  const { category = "now-showing" } = useParams();
  const list = Object.hasOwn(lists, category) ? lists[category] : lists["now-showing"];
  return <Collection key={category} title={list[0]} load={list[1]} />;
}

function Collection({ title, load }) {
  const [movies, setMovies] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    load().then(items => { if (active) setMovies(items); })
      .catch(() => { if (active) setMovies(false); });
    return () => { active = false; };
  }, [load, retry]);

  return <section className="upcoming-page">
    <h1>{title}</h1>
    {movies === null && <p role="status">Loading movies…</p>}
    {movies === false && <p role="alert">Couldn’t load movies. <button onClick={() => {
      setMovies(null); setRetry(n => n + 1);
    }}>Try again</button></p>}
    {movies?.length === 0 && <p>No movies in this collection yet.</p>}
    <div className="upcoming-grid">
      {movies && movies.map(movie => <Link key={movie.id} to={"/movie/" + movie.id}>
        <div className="upcoming-poster">
          {movie.poster_path ? <img loading="lazy" src={TMDB_IMAGE_URL + "/w500" + movie.poster_path} alt="" />
            : <span>Poster coming soon</span>}
        </div>
        <h2>{movie.title}</h2>
        <p>{[movie.release_date?.slice(0, 4), movie.original_language?.toUpperCase()].filter(Boolean).join(" · ")}</p>
      </Link>)}
    </div>
  </section>;
}
