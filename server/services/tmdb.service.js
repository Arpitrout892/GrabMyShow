const BASE_URL = "https://api.themoviedb.org/3";

const request = async (endpoint, retries = 3) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, {
                headers: {
                    Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
                    accept: "application/json",
                },
                signal: AbortSignal.timeout(10000),
            });

            if (!response.ok) {
                throw new Error(`TMDB Error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            if (attempt === retries) {
                throw error;
            }

            await new Promise((resolve) => setTimeout(resolve, 500));
        }
    }
};

export const getNowPlayingFromTMDB = async () => {
    const data = await request("/movie/now_playing");
    return data.results;
};

const mergeMovies = (globalMovies, indianMovies) => {
    const unique = new Map();

    [...globalMovies, ...indianMovies].forEach((movie) => {
        unique.set(movie.id, movie);
    });

    return [...unique.values()].sort(() => Math.random() - 0.5);
};

export const getNowPlayingMovies = async () => {
    const globalMovies = await getNowPlayingFromTMDB();
    const indianMovies = await getIndianMovies();

    return mergeMovies(globalMovies, indianMovies);
};

export const getPopularMovies = async () => {
    const globalData = await request("/movie/popular");
    const indianMovies = await getIndianMovies();

    return mergeMovies(globalData.results, indianMovies);
};

export const getUpcomingMovies = async () => {
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const query = "/discover/movie?sort_by=popularity.desc&primary_release_date.gte=" +
        tomorrow.toISOString().slice(0, 10);
    const [globalData, indianData] = await Promise.all([
        request(query),
        request(query + "&with_origin_country=IN"),
    ]);
    return mergeMovies(globalData.results, indianData.results)
        .filter(movie => movie.release_date > today)
        .sort((a, b) => a.release_date.localeCompare(b.release_date) || a.id - b.id);
};

export const getTopRatedMovies = async () => {
    const data = await request("/movie/top_rated");
    return data.results;
};

export const getMovieDetails = async (id) => {
    return await request(`/movie/${id}?append_to_response=credits,videos,similar`);
};
export const getMovieGenres = async () => {
    const data = await request("/genre/movie/list");
    return data.genres;
};
export const getIndianMovies = async () => {
    const languages = ["hi"];

    const responses = await Promise.all(
        languages.map((lang) =>
            request(
                `/discover/movie?with_original_language=${lang}&sort_by=popularity.desc&vote_count.gte=20`
            )
        )
    );

    const hindiMovies = responses[0].results.filter(
        (movie) => movie.original_language === "hi"
    );

    const unique = new Map();

    hindiMovies.forEach((movie) => {
        unique.set(movie.id, movie);
    });

    return [...unique.values()];
};

export const searchMovies = query => request("/search/movie?include_adult=false&query=" + encodeURIComponent(query));
