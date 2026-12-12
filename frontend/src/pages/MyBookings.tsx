import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { Booking } from "../types";

import { getErrorMessage } from "../services/api";
import { bookingService } from "../services/booking.service";

import {
    formatDate,
    formatPrice,
    hasStarted,
} from "../utils/format";

import {
    EmptyState,
    ErrorMessage,
    Loading,
    SuccessMessage,
} from "../components/common/Feedback";

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      setBookings(await bookingService.getMyBookings());
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings();
  }, []);

  async function handleCancel(booking: Booking) {
    if (busyId) return;

    const confirmed = window.confirm(
      `Cancel ${booking.tickets} ticket(s) for ${booking.event?.name || "this event"}?`
    );

    if (!confirmed) return;

    setBusyId(booking.id);
    setError("");
    setSuccess("");

    try {
      const updated = await bookingService.cancelBooking(
        booking.id
      );

      setBookings((previous) =>
        previous.map((item) =>
          item.id === updated.id
            ? { ...item, ...updated }
            : item
        )
      );

      setSuccess("Booking cancelled successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page-container space-y-5">
      <h1 className="text-3xl font-bold">My Bookings</h1>

      <p className="text-slate-500">
        View and manage your event tickets.
      </p>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {loading ? (
        <Loading />
      ) : bookings.length === 0 ? (
        <>
          <EmptyState
            title="No bookings yet"
            message="Your booked tickets will appear here."
          />

          <Link to="/events" className="btn-primary">
            Explore events
          </Link>
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === "confirmed" &&
              !!booking.event &&
              !hasStarted(booking.event.dateTime);

            return (
              <article key={booking.id} className="panel space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold">
                    {booking.event?.name || "Event unavailable"}
                  </h2>

                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                    booking.status === "confirmed"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}>
                    {booking.status}
                  </span>
                </div>

                {booking.event && (
                  <div className="space-y-1 text-sm text-slate-500">
                    <p>{booking.event.venue}</p>
                    <p>{formatDate(booking.event.dateTime)}</p>
                  </div>
                )}

                <p className="text-sm">
                  {booking.tickets} ticket(s) ×{" "}
                  {formatPrice(booking.unitPrice)}
                </p>

                <p className="text-xs text-slate-500">
                  Booked on {formatDate(booking.bookedAt)}
                </p>

                {booking.cancelledAt && (
                  <p className="text-xs text-slate-500">
                    Cancelled on {formatDate(booking.cancelledAt)}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="text-xl font-bold">
                    {formatPrice(booking.totalPrice)}
                  </p>

                  {canCancel && (
                    <button
                      className="btn-danger"
                      disabled={busyId !== null}
                      onClick={() => handleCancel(booking)}
                    >
                      {busyId === booking.id
                        ? "Cancelling..."
                        : "Cancel booking"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && error && (
        <button className="btn-secondary" onClick={loadBookings}>
          Refresh bookings
        </button>
      )}
    </div>
  );
}