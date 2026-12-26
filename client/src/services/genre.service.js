import { API_URL } from "../constants/api";
import axios from "axios";

export async function getMovieGenres() {
  const response = await axios.get(
    API_URL + "/movies/genres"
  );

  return response.data.genres;
}