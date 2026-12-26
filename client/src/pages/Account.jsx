import { SignInButton } from "@clerk/react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAccount } from "../hooks/useAccount";
import { WishlistButton } from "../context/Account";
import { TMDB_IMAGE_URL } from "../constants/api";
import "./Account.css";
import AdminDashboard from "./AdminDashboard";

export default function Account({ section }) {
  const { id, profile, error } = useAccount();
  if (section === "admin" && profile?.role === "admin") return <AdminDashboard />;
  const title = { wishlist: "My Wishlist", bookings: "My Bookings", admin: "Admin Dashboard" }[section];
  return (
    <section className="account-page">
      <h1>{title}</h1>
      {!id ? <SignInButton mode="modal"><button>Sign in to continue</button></SignInButton>
        : !profile ? <p>{error || "Loading your account…"}</p>
        : section === "wishlist" ? <Wishlist movies={profile.wishlist} />
        : section === "admin" && profile.role !== "admin" ? <p>Administrator access required.</p>
        : <Records key={section} section={section} />}
    </section>
  );
}

function Wishlist({ movies }) {
  if (!movies.length) return <p>Your wishlist is empty. <Link to="/">Explore movies</Link></p>;
  return movies.map(movie => (
    <article key={movie.movieId}>
      {movie.poster && <img src={TMDB_IMAGE_URL + "/w185" + movie.poster} alt="" />}
      <h2><Link to={"/movie/" + movie.movieId}>{movie.title}</Link></h2>
      <WishlistButton movie={movie} />
    </article>
  ));
}

function Records({ section }) {
  const { request } = useAccount();
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    request("/" + section).then(result => {
      if (active) setData(result);
    }).catch(() => { if (active) setData(false); });
    return () => { active = false; };
  }, [request, section]);
  if (data === null) return <p>Loading…</p>;
  if (!data) return <p>Could not load records. Please refresh.</p>;
  if (!data.length) return <p>No bookings yet. <Link to="/">Find a movie</Link></p>;
  return data.map(ticket => (
    <article key={ticket.bookingId}>
      {ticket.poster && <img src={ticket.poster} alt="" />}
      <div>
        <h2>{ticket.movie}</h2>
        <p>{ticket.theatre} · {ticket.date} · {ticket.time}</p>
        <p>{ticket.selectedSeats.join(", ")} · ₹{ticket.totalPrice} · Demo booking</p>
      </div>
      <Link className="ticket-link" to={"/booking-success/" + ticket.bookingId}>View ticket</Link>
    </article>
  ));
}

export function MyTicket({ bookingId, children }) {
  const { id, request } = useAccount();
  const [ticket, setTicket] = useState(null);
  useEffect(() => {
    if (!id) return;
    let active = true;
    request("/bookings/" + bookingId).then(data => {
      if (active) setTicket(data);
    }).catch(() => { if (active) setTicket(false); });
    return () => { active = false; };
  }, [id, bookingId, request]);
  if (id && ticket) return children(ticket);
  return <section className="account-page">{!id ? <SignInButton mode="modal" /> :
    ticket === false ? "Ticket unavailable." : "Loading ticket…"}</section>;
}
