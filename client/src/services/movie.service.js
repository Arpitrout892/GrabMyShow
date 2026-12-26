import { movieApi } from "../api/movie.api";

export async function searchMovies(query) {
  if (!query.trim()) return [];
  const { data } = await movieApi.get("/search", { params: { query: query.trim() } });
  return data.results;
}

export { getMovieDetails } from "../api/movie.api";
