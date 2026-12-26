import { API_URL } from "../constants/api";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Send } from "lucide-react";
import "./Company.css";

const titles = { about: "About Me", contact: "Contact Us", privacy: "Privacy Policy", terms: "Terms & Conditions" };

function ContactForm() {
  const [status, setStatus] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(API_URL + "/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) {
        setStatus(response.status === 429 ? "Too many messages. Please try again later." :
          response.status === 400 ? "Check your email and fill in every field." : "Couldn’t save your message. Please try again.");
        return;
      }
      form.reset();
      setStatus("Thanks! Your message is in the project inbox.");
    } catch { setStatus("Couldn’t reach the server. Please try again."); }
  }
  return <>
    <p>Found a bug or have a question about GrabMyShow? Send Arpit a message. Include the movie and theatre if they’re relevant.</p>
    <form onSubmit={submit}>
      <label>Name<input required name="name" autoComplete="name" maxLength={80} /></label>
      <label>Email address<input required type="email" name="email" autoComplete="email" maxLength={254} /></label>
      <label>Subject<input required name="subject" maxLength={120} /></label>
      <label>Message<textarea required name="message" rows={5} maxLength={2000} /></label>
      <p>Your message goes to the project admin. Please leave out passwords, codes and payment details.</p>
      <button disabled={status === "sending"}><Send size={16} />{status === "sending" ? "Sending…" : "Send message"}</button>
      <div role="status">{status !== "sending" && status}</div>
    </form>
  </>;
}

export default function Company({ page }) {
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  return <section className="company-page">
    <div className="company-heading"><Link to="/">GrabMyShow</Link> / {titles[page]}</div>
    <h1>{titles[page]}</h1>
    {page === "about" && <>
      <h2>Hi, I’m Arpit Rout.</h2>
      <p>I’m building GrabMyShow as a MERN stack portfolio project. I wanted to see what happens between picking a film and getting a ticket, especially when two people choose the same seat.</p>
      <p>GrabMyShow includes personal wishlists, saved tickets, seat availability and a dashboard for managing shows. React handles the screens, Express and Node.js handle requests, and MongoDB keeps track of the bookings.</p>
      <h2>Try the booking flow</h2>
      <p>Choose a movie, pick a theatre and select seats. The checkout is a demo, so you can explore it without spending money.</p>
      <Link to="/contact">Get in touch <ArrowUpRight size={16} /></Link>
    </>}
    {page === "contact" && <ContactForm />}
    {page === "privacy" && <>
      <p>This policy describes what this portfolio app stores when you browse, sign in or send a message.</p>
      <h2>Account and booking data</h2>
      <p>Clerk handles sign-in. GrabMyShow stores your Clerk ID, name, email, profile image URL, sign-in methods and account role. It saves your wishlist and demo bookings, including seats and showtimes, so you can return to them later.</p>
      <h2>Messages and service providers</h2>
      <p>The contact form stores your name, email, subject and message in MongoDB for project admins to review. Clerk provides authentication. TMDB supplies movie data and images and receives search requests. The demo checkout does not collect card or bank details.</p>
      <h2>Managing your data</h2>
      <p>You can remove saved movies from your wishlist. Records remain in the project database until removed. Deleting a sign-in account may leave booking records behind. To request access, corrections or deletion, use <Link to="/contact">Contact Us</Link>.</p>
    </>}
    {page === "terms" && <>
      <h2>Demo bookings only</h2>
      <p>GrabMyShow is a portfolio project. Theatres, prices, seat layouts and showtimes are simulated. No money changes hands. Tickets and QR codes cannot be used for cinema admission.</p>
      <h2>Using your account</h2>
      <p>Keep your sign-in details private. Use your own account and avoid sending spam, creating misleading bookings or interfering with other users’ access.</p>
      <h2>Movie information</h2>
      <p>Release dates and listings can change. Confirm real screenings directly with the cinema. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <h2>Questions</h2>
      <p>Read the <Link to="/privacy">Privacy Policy</Link> or <Link to="/contact">contact the project admin</Link> about these terms.</p>
    </>}
  </section>;
}
