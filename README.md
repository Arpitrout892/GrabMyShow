# GrabMyShow

GrabMyShow is a MERN portfolio project for exploring movies and booking cinema seats. Movie information comes from TMDB. The theatres, schedules, checkout and tickets are a simulation. No money changes hands.

## What you can try

- Browse releases, search for movies, watch trailers and save favourites.
- Sign in through Clerk with Google or email and password.
- Select a city, theatre, date and seats. The server calculates prices from the seating layout.
- Reopen past bookings and download a PDF ticket with a QR code.
- As an admin, review booking trends, pause or resume shows and read contact messages.

A unique MongoDB index on show, date and seat prevents overlapping bookings. If two people try to book the same seat, the second request receives HTTP 409. The backend checks signed Clerk sessions and restricts tickets to their owner.

## Run locally

Use Node.js 24, npm and a dedicated MongoDB database. Create a Clerk application and obtain an API key and read access token from [TMDB](https://developer.themoviedb.org/docs/getting-started).

```sh
git clone https://github.com/Arpitrout892/GrabMyShow.git
cd GrabMyShow
npm ci --prefix client
npm ci --prefix server
```

Copy each directory’s `.env.example` to `.env` and fill in the values. Use the Clerk Frontend API origin including HTTPS for `CLERK_ISSUER`. Keep the Clerk secret and TMDB read token on the server. Vite exposes all `VITE_` variables to the browser. For Atlas, allow your development machine’s IP in the project network settings.

For a **new, empty demo database only**, run `node seed/seedData.js` from the server directory. This script clears existing theatres and shows before inserting sample data. Skip it on a populated database.

Start the two services in separate terminals from the project root.

```sh
npm run dev --prefix server
```

```sh
npm run dev --prefix client
```

Open [GrabMyShow](http://localhost:5173). The API listens on port 8000. See [account setup](docs/ACCOUNTS.md) for profile verification, optional webhooks, admin roles and the isolated MongoDB integration test.

## Project structure

| Directory | Contents |
| --- | --- |
| client | React, Vite, React Router, Clerk and the booking interface |
| server | Express routes, Mongoose models, session verification and TMDB integration |
| docs | Account setup and development notes |

Run `npm run build --prefix client` to create a production frontend build.

## Credits

Built on the [original GrabMyShow project](https://github.com/Bhaktiprasadmaharana/GrabMyShow) by Bhakti Prasad Maharana. This version adds persistent bookings, account-specific wishlists, expanded seating layouts, admin controls and a contact inbox.

This product uses the TMDB API but is not endorsed or certified by TMDB.
