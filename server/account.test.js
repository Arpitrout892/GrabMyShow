import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import { generateKeyPair, SignJWT } from "jose";
import { sessionGuard } from "./services/session.js";
import routes from "./routes/user.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import { getShowsByMovie } from "./controllers/show.controller.js";
import User from "./models/User.js";
import Theatre from "./models/Theatre.js";
import Show from "./models/Show.js";
import Booking from "./models/Booking.js";

test("private user data, roles and demo checkout", async t => {
  const dbName = "gms_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect("mongodb://127.0.0.1:27019/" + dbName, { serverSelectionTimeoutMS: 4000 });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  delete process.env.CLERK_SECRET_KEY;
  process.env.CLIENT_URL = "http://localhost:5173";
  await Promise.all([User.init(), Booking.init()]);
  const theatre = await Theatre.create({ name: "Miraj Cinemas", city: "Cuttack", address: "Test" });
  const show = await Show.create({ movieId: 42, theatre: theatre.id, showDate: new Date(), showTime: "2:00 PM", ticketPrice: 220 });
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const issuer = "https://example.invalid";
  const token = (id, origin = process.env.CLIENT_URL) => new SignJWT({ sid: "sess_test", azp: origin })
    .setProtectedHeader({ alg: "RS256" }).setIssuedAt().setExpirationTime("1m")
    .setIssuer(issuer).setSubject(id).sign(privateKey);
  const a = await token("user_a"), b = await token("user_b");
  const app = express();
  app.use(express.json());
  app.use("/contact", contactRoutes);
  app.get("/shows/:movieId", getShowsByMovie);
  app.use(sessionGuard(issuer, publicKey), routes);
  app.use((err, req, res, next) => res.status(err.code === 11000 ? 409 : 500).json({ error: err.message }));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise(resolve => server.once("listening", resolve));
  async function call(auth, path, method = "GET", body, status = 200) {
    const response = await fetch("http://127.0.0.1:" + server.address().port + path, {
      headers: { authorization: "Bearer " + auth, "content-type": "application/json" },
      method, body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, status, path + " " + JSON.stringify(data));
    return data;
  }
  await call("invalid", "/bookings", "GET", undefined, 401);
  await call(await token("user_a", "https://example.invalid"), "/bookings", "GET", undefined, 401);
  const profile = { email: "test@example.invalid", role: "admin", clerkId: "user_b", authProviders: ["google"] };
  assert.equal((await call(a, "/me", "PUT", profile)).role, "user");
  assert.equal((await call(a, "/me", "PUT", { ...profile, firstName: "Changed" })).firstName, "Changed");
  assert.equal(await User.countDocuments(), 1);
  await call(b, "/me", "PUT", { email: "other@example.invalid", authProviders: ["password"] });
  await call(a, "/admin", "GET", undefined, 403);
  await User.updateOne({ clerkId: "user_b" }, { role: "admin" });
  assert.equal((await call(b, "/admin")).users, 2);
  const message = { name: "Example", email: "test@example.org", subject: "Question", message: "Test message" };
  await call("", "/contact", "POST", message, 201);
  await call(a, "/admin/messages", "GET", undefined, 403);
  assert.equal((await call(b, "/admin/messages")).messages[0].message, message.message);
  const item = { title: "Sample" };
  await call(a, "/wishlist/42", "PUT", item);
  assert.equal((await call(a, "/wishlist/42", "PUT", item)).length, 1);
  assert.equal((await call(b, "/me", "PUT", {})).wishlist.length, 0);
  assert.equal((await call(a, "/wishlist/42", "DELETE")).length, 0);
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
  const body = { date, showId: show.id, movie: "Sample", language: "English", format: "2D",
    totalPrice: 1, clerkId: "user_b", selectedSeats: ["A1", "A2"] };
  const ticket = await call(a, "/bookings", "POST", body, 201);
  assert.equal(ticket.totalPrice, 360);
  assert.equal((await call(a, "/bookings")).length, 1);
  assert.equal((await call(b, "/bookings")).length, 0);
  await call(b, "/bookings/" + ticket.bookingId, "GET", undefined, 404);
  await call(a, "/bookings/" + ticket.bookingId);
  const dashboard = await call(b, "/admin");
  assert.equal(dashboard.value, 360);
  assert.equal(dashboard.seats, 2);
  assert.equal(dashboard.daily.at(-1).count, 1);
  assert.equal(dashboard.popular[0].title, "Sample");
  assert.equal(dashboard.theatres[0].active, 1);
  const path = "/admin/shows/" + show.id;
  await call(a, path, "PATCH", { isActive: false }, 403);
  assert.equal((await call(b, "/admin/theatres/" + theatre.id + "/shows")).length, 1);
  await call(b, path, "PATCH", { isActive: false });
  assert.equal((await call(b, "/admin")).shows, 0);
  await call(a, "/bookings/" + ticket.bookingId);
  await call(a, "/bookings", "POST", { ...body, selectedSeats: ["A4"] }, 404);
  await call(b, path, "PATCH", { isActive: true });
  await call(b, "/bookings", "POST", { ...body, selectedSeats: ["A2","A3"] }, 409);
  const availability = await call("", "/shows/42?date=" + date);
  assert.deepEqual(availability.shows[0].bookedSeats, body.selectedSeats);
});
