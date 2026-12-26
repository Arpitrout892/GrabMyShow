import { useEffect, useState } from "react";
import { Users, Ticket, IndianRupee, Projector, RefreshCw } from "lucide-react";
import { useAccount } from "../hooks/useAccount";
import { getNowPlayingMovies } from "../api/movie.api";
import "./AdminDashboard.css";

const number = new Intl.NumberFormat("en-IN");
const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" });

export default function AdminDashboard() {
  const { request } = useAccount();
  const [data, setData] = useState(null);
  const [version, setVersion] = useState(0);
  const [venue, setVenue] = useState("");
  const [failed, setFailed] = useState(false);
  const refresh = () => setVersion(n => n + 1);
  useEffect(() => {
    let active = true;
    request("/admin").then(result => {
      if (active) { setData(result); setFailed(false); }
    }).catch(() => { if (active) { setData(null); setFailed(true); } });
    return () => { active = false; };
  }, [request, version]);

  const peak = Math.max(1, ...(data?.daily || []).map(day => day.count));
  return <section className="admin-board">
    <header>
      <div><small>GrabMyShow / Administration</small><h1>Admin dashboard</h1></div>
      <button onClick={refresh}><RefreshCw size={16} /> Refresh</button>
    </header>
    {failed ? <p role="alert">Dashboard unavailable. Check your access and refresh.</p> : !data ? <p>Loading dashboard…</p> : <>
      <div className="admin-metrics">
        {[
          [Users, "Registered users", data.users],
          [Ticket, "Bookings", data.bookings],
          [IndianRupee, "Demo value", data.value],
          [Projector, "Active shows", data.shows],
        ].map(([Icon, label, value]) => <div key={label}>
          <Icon size={21} /><span>{label}</span><strong>{label === "Demo value" && "₹"}{number.format(value)}</strong>
        </div>)}
      </div>
      <div className="admin-insights">
        <section>
          <h2>Bookings this week</h2><p>Last 7 days · India time</p>
          <div className="admin-chart">
            {data.daily.map(({ date, count }) => <div key={date} title={date}>
              <b>{count}</b><i style={{ height: 3 + 90 * count / peak }} />
              <time dateTime={date}>{weekday.format(new Date(date))}</time>
            </div>)}
          </div>
        </section>
        <section>
          <h2>Top movies</h2><p>{data.seats} seats booked across all movies · All time</p>
          {!data.popular.length && <p>No bookings yet.</p>}
          {data.popular.map((movie, i) => <div className="admin-rank" key={movie._id}>
            <small>0{i + 1}</small><span>{movie.title}</span><b>{movie.seats} seats</b>
          </div>)}
        </section>
      </div>
      <section className="admin-schedules">
        <h2>Manage shows</h2>
        <p>Pausing a show stops new bookings across all dates. Existing tickets stay valid.</p>
        <select aria-label="Theatre" value={venue} onChange={event => setVenue(event.target.value)}>
          <option value="">Select a theatre ({data.theatres.length})</option>
          {data.theatres.map(t => <option key={t._id} value={t._id}>{t.city} · {t.name} ({t.active}/{t.total} active)</option>)}
        </select>
        {venue && <Shows key={venue} venue={venue} version={version} refresh={refresh} />}
      </section>
      <Inbox key={version} />
    </>}
  </section>;
}

function Inbox() {
  const { request } = useAccount();
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    let timer;
    async function load() {
      try {
        const result = await request("/admin/messages?page=" + page);
        if (active) setData(result);
      } catch {
        if (active) setData(false);
      } finally {
        if (active && page === 0) timer = setTimeout(load, 30000);
      }
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [page, request]);
  return <section className="admin-inbox">
    <h2>Contact inbox</h2>
    {page === 0 && <p>Checks for new messages every 30 seconds.</p>}
    {!data && <p>{data === false ? "Unable to load messages." : "Loading messages…"}</p>}
    {data && !data.messages.length && <p>No messages yet.</p>}
    {data && data.messages.map(item => <details key={item._id}>
      <summary>{item.subject} · {item.name} · {new Date(item.createdAt).toLocaleDateString("en-IN")}</summary>
      <p>{item.message}</p>
      <a href={"mailto:" + item.email}>Reply to {item.email}</a>
    </details>)}
    {page > 0 && <button onClick={() => setPage(page - 1)}>Newer messages</button>}
    {data?.more && <button onClick={() => setPage(page + 1)}>Older messages</button>}
  </section>;
}

function Shows({ venue, version, refresh }) {
  const { request } = useAccount();
  const [shows, setShows] = useState(null);
  const [names, setNames] = useState({});
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    getNowPlayingMovies().then(movies => {
      if (active) setNames(Object.fromEntries(movies.map(m => [m.id, m.title])));
    }).catch(() => { /* Older shows can still be managed by movie ID. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    request("/admin/theatres/" + venue + "/shows").then(rows => {
      if (active) setShows(rows);
    }).catch(() => { if (active) setShows(false); });
    return () => { active = false; };
  }, [request, venue, version]);

  async function toggle(show) {
    setBusy(true);
    setMessage("");
    try {
      const updated = await request("/admin/shows/" + show._id, "PATCH", { isActive: !show.isActive });
      setShows(rows => rows.map(row => row._id === show._id ? { ...row, ...updated } : row));
      setMessage(updated.isActive ? "Show resumed." : "Show paused.");
      refresh();
    } catch { setMessage("Could not update the show. Refresh and try again."); }
    finally { setBusy(false); }
  }

  if (!shows) return <p>{shows === false ? "Could not load shows." : "Loading shows…"}</p>;
  const rows = shows.filter(s => [s.movieId, names[s.movieId], s.showTime].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <input type="search" aria-label="Filter shows" placeholder="Search by movie, ID or time" value={query} onChange={e => setQuery(e.target.value)} />
    <p role="status">{message} {rows.length} shows</p>
    <div className="admin-list">
      {rows.map(s => <div key={s._id}>
        <strong>{names[s.movieId] || "Movie #" + s.movieId}</strong>
        <span>Screen {s.screen} · {s.showTime}</span>
        <span className={s.isActive ? "show-live" : ""}>{s.isActive ? "Active" : "Paused"}</span>
        <button disabled={busy} onClick={() => toggle(s)}>{s.isActive ? "Pause" : "Resume"}</button>
      </div>)}
    </div>
  </>;
}
