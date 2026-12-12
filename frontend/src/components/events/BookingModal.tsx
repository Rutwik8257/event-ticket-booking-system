import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";

import { getErrorMessage } from "../../services/api";
import { bookingService } from "../../services/booking.service";
import type { Booking, Event } from "../../types";
import { canBookEvent, formatPrice } from "../../utils/format";
import { ErrorMessage } from "../common/Feedback";

interface Props {
  event: Event;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

export default function BookingModal({
  event,
  onClose,
  onSuccess,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  const validQuantity =
    Number.isInteger(tickets) &&
    tickets >= 1 &&
    tickets <= event.seatsAvailable;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy || !validQuantity || !canBookEvent(event)) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const booking = await bookingService.bookTickets(
        event.id,
        tickets
      );

      onSuccess(booking);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 shadow-xl backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id="booking-title" className="text-xl font-bold">
        Book your tickets
      </h2>

      <p className="mt-2 text-slate-600">{event.name}</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <ErrorMessage message={error} />

        <p className="text-sm text-slate-500">
          {event.seatsAvailable} seats available
        </p>

        <label className="block">
          <span className="field-label">Ticket quantity</span>
          <input
            className="input-field"
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            required
            disabled={busy}
            value={tickets}
            onChange={(e) => setTickets(Number(e.target.value))}
          />
        </label>

        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Estimated total</p>

          <p className="mt-1 text-2xl font-bold text-indigo-600">
            {formatPrice(
              validQuantity ? event.ticketPrice * tickets : 0
            )}
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={onClose}
          >
            Close
          </button>

          <button
            className="btn-primary"
            disabled={
              busy || !validQuantity || !canBookEvent(event)
            }
          >
            {busy ? "Booking..." : "Confirm booking"}
          </button>
        </div>
      </form>
    </dialog>
  );
}