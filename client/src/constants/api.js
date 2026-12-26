const origin = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8000" : "");
export const API_URL = origin.replace(/\/+$/, "") + "/api";
export const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p";
