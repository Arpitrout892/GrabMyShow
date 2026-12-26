import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import Account, { MyTicket } from "../pages/Account";
import MainLayout from "../pages/Layout/MainLayout";
import Home from "../pages/Home/Home";
import MovieDetails from "../pages/MovieDetails/MovieDetails";
import Booking from "../pages/Booking/Booking";
import SeatSelection from "../pages/SeatSelection/SeatSelection";
import Movies from "../pages/Movies/Movies";
import Company from "../pages/Company";
import Upcoming from "../pages/Upcoming/Upcoming";
import NotFound from "../pages/NotFound/NotFound";
import Payment from "../pages/Payment/Payment";
import BookingSuccess from "../pages/BookingSuccess/BookingSuccess";

function TicketRoute() {
  const { bookingId } = useParams();
  return <MyTicket key={bookingId} bookingId={bookingId}>
    {ticket => <BookingSuccess ticket={ticket} />}
  </MyTicket>;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/book/:id" element={<Booking />} />
          <Route path="/seat-selection/:id" element={<SeatSelection />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/movies/:category?" element={<Movies />} />
          {["about", "contact", "privacy", "terms"].map(page =>
            <Route key={page} path={"/" + page} element={<Company key={page} page={page} />} />
          )}
          <Route path="/upcoming" element={<Upcoming />} />
          <Route path="/wishlist" element={<Account section="wishlist" />} />
          <Route path="/bookings" element={<Account section="bookings" />} />
          <Route path="/admin" element={<Account section="admin" />} />
          <Route path="/booking-success/:bookingId" element={<TicketRoute />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
