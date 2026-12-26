# Local accounts

Use http://localhost:5173 for the React app. In server/.env set CLERK_ISSUER to the HTTPS origin of the Clerk Frontend API for the application that issued the client's publishable key. For another frontend origin, set CLIENT_URL as well. Keep secrets out of client/.env.

The server verifies session tokens against the issuer's public keys. Account ownership uses the Clerk user ID. Email is never used to sign in, merge accounts or authorize requests. Google and password login can belong to the same Clerk user. The providers list records enabled methods, not which one was used last.

Each signed-in visit and Clerk profile change syncs display fields. Without CLERK_SECRET_KEY, these fields come from the browser and are unverified. Set CLERK_SECRET_KEY in server/.env and restart the backend for server-fetched profiles. For background changes while the user is away, configure Clerk to send user.created, user.updated and user.deleted to a public HTTPS endpoint at /api/users/webhook and set WEBHOOK_SECRET on the server. Existing users sync on their next visit. User deletion removes the profile and wishlist. Booking records remain associated with the original Clerk ID.

## Roles

All new accounts start as users. To grant admin permission, verify the person's user ID directly in the Clerk dashboard. Do not trust an unverified email in MongoDB. After their first visit, run the following from the server directory, replacing user_EXAMPLE with that ID.

    node set-role.js user_EXAMPLE admin

Refresh the site to see Admin. To revoke access, run the same command with user instead of admin. The dashboard shows aggregate booking data and theatre schedules. Pausing a show prevents new bookings across all dates without changing existing tickets.

## Testing

With local MongoDB running on port 27019, run node --test account.test.js from server. It uses a temporary database. Checkout is a demo and never processes money.
