import "../../styles/MovieSection.css";
import MovieCard from "./MovieCard";
import { Link } from "react-router-dom";
import { useLayoutEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

function MovieSection({ title, movies = [], genres = [], viewAllPath, loop = false }) {
  const sliderRef = useRef(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(true);

  const repeat = loop && movies.length > 1;

  useLayoutEffect(() => {
    const slider = sliderRef.current;
    let span = 0;
    let settle;

    function recenter() {
      const x = slider.scrollLeft;
      if (x < span || x >= 2 * span) {
        slider.scrollTo({ left: span + (x % span), behavior: "instant" });
      }
    }

    function update() {
      const x = slider.scrollLeft;
      if (repeat && span > slider.clientWidth) {
        // Let smooth arrow navigation finish before jumping to the identical card.
        clearTimeout(settle);
        if (x <= 1 || x + slider.clientWidth >= slider.scrollWidth - 1) recenter();
        else settle = setTimeout(recenter, 140);
        setShowLeft(true);
        setShowRight(true);
      } else {
        setShowLeft(x > 1);
        setShowRight(x + slider.clientWidth < slider.scrollWidth - 1);
      }
    }

    function measure() {
      if (repeat) {
        const cards = slider.children;
        span = cards[movies.length].offsetLeft - cards[0].offsetLeft;
      }
      update();
    }

    measure();
    slider.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(slider);
    return () => {
      clearTimeout(settle);
      slider.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [movies, repeat]);

  function move(direction) {
    const slider = sliderRef.current;
    const cards = slider.children;
    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : slider.clientWidth;
    const count = Math.max(1, Math.floor(Math.min(800, slider.clientWidth) / step));
    slider.scrollBy({ left: direction * count * step, behavior: "smooth" });
  }

  return (
    <section className="movie-section">
      <div className="section-header">
        <h2>{title}</h2>
        {viewAllPath && <Link className="view-all-btn" to={viewAllPath}
          aria-label={`View all ${title} movies`}>View All →</Link>}
      </div>

      <div className="movie-slider-wrapper">
        {showLeft && (
          <button className="slider-btn left" aria-label={`Previous ${title} movies`} onClick={() => move(-1)}>
            <FaChevronLeft />
          </button>
        )}

        <div className="movie-grid" ref={sliderRef}>
          {(repeat ? [0, 1, 2] : [1]).map(copy => movies.map(movie => (
            <MovieCard
              key={copy + "-" + movie.id}
              duplicate={copy !== 1}
              movie={movie}
              genres={genres}
            />
          )))}
        </div>

        {showRight && (
          <button className="slider-btn right" aria-label={`Next ${title} movies`} onClick={() => move(1)}>
            <FaChevronRight />
          </button>
        )}
      </div>
    </section>
  );
}

export default MovieSection;
