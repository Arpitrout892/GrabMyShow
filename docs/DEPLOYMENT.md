# Deploy GrabMyShow

Use the same GitHub repository and the main branch for both services. Keep local environment files private. The examples below are placeholders.

## Render API

1. Create a Blueprint from the repository using the root `render.yaml`. Keep the root directory at the repository root. The server imports the shared seating layout from client/src/data.
2. Enter these values in Render. If you do not know the Vercel origin yet, use `https://pending.invalid` for CLIENT_URL and replace it after Vercel assigns a domain.

| Variable | Value |
| --- | --- |
| CLIENT_URL | Exact browser origin such as `https://your-project.vercel.app`, without a path |
| MONGODB_URI | Atlas connection string with the database name `/grabmyshow`. Use a dedicated database user with readWrite on that database. |
| TMDB_API_KEY | TMDB API Read Access Token, without a Bearer prefix |
| CLERK_ISSUER | HTTPS Clerk Frontend API origin, without trailing slash |
| CLERK_SECRET_KEY | Server secret from the matching Clerk instance |

3. Add the [Render service outbound ranges](https://render.com/docs/outbound-ip-addresses) to Atlas Network Access. Retry the deploy if it started before Atlas allowed the connection. Do not run the seed or migration scripts on the populated database.
4. Check `https://your-api.onrender.com/health` for `{"ready":true}`. Render supplies PORT. Leave the local DNS override unset on Render.

## Vercel frontend

1. Import the repository with **client** as the Root Directory and Vite as the framework. Choose Node.js 24. The included vercel.json handles direct visits to React Router paths.
2. Set `VITE_API_URL` to the actual Render HTTPS origin without `/api`. Set `VITE_CLERK_PUBLISHABLE_KEY` to the public key for the same instance as the API. No server secrets belong in Vercel.
3. Deploy and copy the stable frontend origin into Render's CLIENT_URL. Redeploy Render after saving. Changing a Vite setting requires rebuilding the frontend.

## Before sharing

- Confirm Clerk permits the chosen domain and Google redirect. Follow [Clerk's production guide](https://clerk.com/docs/guides/development/deployment/production) for a public launch. A new Clerk instance has different user IDs. Grant the admin role only to a verified ID from that instance using [account setup](ACCOUNTS.md).
- Optional background sync uses the Render endpoint `/api/users/webhook` and WEBHOOK_SECRET. Normal sign-in sync works without it.
- Test a direct reload of /upcoming, search, sign-in, a wishlist change, a demo booking, and the private admin inbox. The API accepts only the configured frontend origin. Preview URLs do not inherit access.
- If local and hosted services use the same database, changes are shared. Use a separate demo database if you want to keep development records isolated.
