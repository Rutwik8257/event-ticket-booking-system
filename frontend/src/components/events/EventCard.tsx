import {
    CalendarDays,
    MapPin,
    Ticket,
} from "lucide-react";

import type { Event } from "../../types";

import {
    canBookEvent,
    formatDate,
    formatPrice,
    hasStarted,
} from "../../utils/format";

interface Props {
  event: Event;
  onBook: (event: Event) => void;
}

export default function EventCard({ event, onBook }: Props) {
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex h-32 items-center justify-center bg-gradient-to-br from-indigo-100 to-violet-200">
        <Ticket size={48} className="text-indigo-500" />
      </div>

      <div className="space-y-3 p-5">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
          {event.category}
        </span>

        <h2 className="text-lg font-bold">{event.name}</h2>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <MapPin size={16} />
          {event.venue}
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={16} />
          {formatDate(event.dateTime)}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-lg font-bold">
              {formatPrice(event.ticketPrice)}
            </p>
            <p className="text-xs text-slate-500">per ticket</p>
          </div>

          <span className={`text-xs font-medium ${
            soldOut ? "text-red-600" : "text-emerald-600"
          }`}>
            {event.seatsAvailable} seats left
          </span>
        </div>

        <button
          className="btn-primary w-full"
          disabled={!canBookEvent(event)}
          onClick={() => onBook(event)}
        >
          {started
            ? "Event started"
            : soldOut
              ? "Sold out"
              : "Book tickets"}
        </button>
      </div>
    </article>
  );
}