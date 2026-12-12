import { useCallback, useEffect, useState } from "react";
import { Ticket } from "lucide-react";

import type {
    Booking,
    Event,
    EventFilters as Filters,
} from "../types";

import { getErrorMessage } from "../services/api";
import { eventService } from "../services/event.service";
import { formatPrice } from "../utils/format";

import BookingModal from "../components/events/BookingModal";
import EventCard from "../components/events/EventCard";
import EventFilters from "../components/events/EventFilters";

import {
    EmptyState,
    ErrorMessage,
    Loading,
    SuccessMessage,
} from "../components/common/Feedback";

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [filters, setFilters] = useState<Filters>({});
  const [selected, setSelected] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = Object.keys(filters).length
        ? await eventService.searchEvents(filters)
        : await eventService.getEvents();

      setEvents(data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  function handleBookingSuccess(booking: Booking) {
    setSelected(null);

    setSuccess(
      `Booking confirmed! ${booking.tickets} ticket(s) booked for ${formatPrice(booking.totalPrice)}.`
    );

    void loadEvents();
  }

  return (
    <div className="page-container space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-purple-700 p-8 text-white sm:p-14">
        {/* decorative circles */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/5" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-indigo-200">
            <Ticket size={13} />
            Welcome to Eventra
          </div>

          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
            Book Unforgettable
            <span className="block text-indigo-300">Experiences</span>
          </h1>

          <p className="mt-4 text-base text-indigo-100 sm:text-lg">
            Concerts, tech talks, festivals &amp; more — discover what's
            happening near you and grab your seats before they're gone.
          </p>

          {/* category chips */}
          <div className="mt-6 flex flex-wrap gap-2">
            {["Technology", "Music", "Sports", "Comedy", "Arts"].map((cat) => (
              <span
                key={cat}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white hover:bg-white/20 cursor-pointer transition"
              >
                {cat}
              </span>
            ))}
          </div>
        </div>
      </section>

      <EventFilters
        loading={loading}
        onSearch={(filters) => {
          setSuccess("");
          setFilters(filters);
        }}
      />

      <SuccessMessage message={success} />
      <ErrorMessage message={error} />

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Upcoming events</h2>
        <span className="text-sm text-slate-500">
          {events.length} events
        </span>
      </div>

      {loading ? (
        <Loading message="Finding events..." />
      ) : error ? (
        <button className="btn-secondary" onClick={loadEvents}>
          Try again
        </button>
      ) : events.length === 0 ? (
        <EmptyState
          title="No events found"
          message="Try changing your search or filters."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={(event) => {
                setSuccess("");
                setSelected(event);
              }}
            />
          ))}
        </div>
      )}

      {selected && (
        <BookingModal
          event={selected}
          onClose={() => setSelected(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
}