import type { FormEvent } from "react";
import { useEffect, useState } from "react";

import { Pencil, Plus, Trash2 } from "lucide-react";

import { getErrorMessage } from "../services/api";
import { eventService } from "../services/event.service";
import type { Event, EventInput } from "../types";

import {
    formatDate,
    formatPrice,
    toLocalDateTime,
} from "../utils/format";

import {
    EmptyState,
    ErrorMessage,
    Loading,
    SuccessMessage,
} from "../components/common/Feedback";

const emptyForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  dateTime: "",
  ticketPrice: "",
  seatsAvailable: "",
};

export default function AdminDashboard() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [seatEvent, setSeatEvent] = useState<Event | null>(null);
  const [seats, setSeats] = useState("1");

  async function loadEvents() {
    setLoading(true);

    try {
      setEvents(await eventService.getEvents());
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEvents();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setSeatEvent(null);
    setError("");
    setShowForm(true);
  }

  function openEdit(event: Event) {
    setEditing(event);
    setSeatEvent(null);
    setError("");

    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTime(event.dateTime),
      ticketPrice: String(event.ticketPrice / 100),
      seatsAvailable: String(event.seatsAvailable),
    });

    setShowForm(true);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const input: EventInput = {
        eventCode: form.eventCode,
        name: form.name,
        venue: form.venue,
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Math.round(Number(form.ticketPrice) * 100),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editing) {
        const update: Partial<
          Omit<EventInput, "seatsAvailable">
        > = {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          category: input.category,
          ticketPrice: input.ticketPrice,
        };

        // Avoid rescheduling when the date field was not changed.
        if (form.dateTime !== toLocalDateTime(editing.dateTime)) {
          update.dateTime = input.dateTime;
        }

        await eventService.updateEvent(editing.id, update);
        setSuccess("Event updated successfully.");
      } else {
        await eventService.createEvent(input);
        setSuccess("Event created successfully.");
      }

      setShowForm(false);
      setEditing(null);

      await loadEvents();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(event: Event) {
    if (!window.confirm(`Delete "${event.name}"?`)) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await eventService.deleteEvent(event.id);
      setSuccess("Event deleted successfully.");
      await loadEvents();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSeats(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!seatEvent) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await eventService.addSeats(seatEvent.id, Number(seats));
      setSeatEvent(null);
      setSuccess("Seats added successfully.");
      await loadEvents();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const totalSeats = events.reduce(
    (total, event) => total + event.totalSeats,
    0
  );

  const availableSeats = events.reduce(
    (total, event) => total + event.seatsAvailable,
    0
  );

  return (
    <div className="page-container space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="mt-1 text-slate-500">
            Manage upcoming events and ticket availability.
          </p>
        </div>

        <button
          className="btn-primary"
          disabled={busy}
          onClick={openCreate}
        >
          <Plus size={18} />
          Create event
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Upcoming events", value: events.length },
          { label: "Total capacity", value: totalSeats },
          { label: "Available seats", value: availableSeats },
        ].map((item) => (
          <div className="panel" key={item.label}>
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-2 text-3xl font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      <ErrorMessage message={error} />
      <SuccessMessage message={success} />

      {showForm && (
        <form onSubmit={handleSave} className="panel space-y-4">
          <h2 className="text-xl font-bold">
            {editing ? "Edit event" : "Create event"}
          </h2>

          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            {([
              ["eventCode", "Event code"],
              ["name", "Event name"],
              ["venue", "Venue"],
              ["category", "Category"],
            ] as const).map(([key, label]) => (
              <label key={key}>
                <span className="field-label">{label}</span>
                <input
                  className="input-field"
                  required
                  value={form[key]}
                  onChange={(e) =>
                    setForm({ ...form, [key]: e.target.value })
                  }
                />
              </label>
            ))}

            <label>
              <span className="field-label">Event date and time</span>
              <input
                className="input-field"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) =>
                  setForm({ ...form, dateTime: e.target.value })
                }
              />
            </label>

            <label>
              <span className="field-label">Ticket price (₹)</span>
              <input
                className="input-field"
                type="number"
                min="0"
                max="1000000"
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) =>
                  setForm({ ...form, ticketPrice: e.target.value })
                }
              />
            </label>

            {!editing && (
              <label>
                <span className="field-label">Available seats</span>
                <input
                  className="input-field"
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  required
                  value={form.seatsAvailable}
                  onChange={(e) =>
                    setForm({ ...form, seatsAvailable: e.target.value })
                  }
                />
              </label>
            )}
          </fieldset>

          <div className="flex gap-3">
            <button className="btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Save event"}
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {seatEvent && (
        <form onSubmit={handleAddSeats} className="panel space-y-4">
          <h2 className="font-bold">
            Add seats — {seatEvent.name}
          </h2>

          <p className="text-sm text-slate-500">
            Seats can only be increased. To reduce capacity, delete and recreate the event.
          </p>

          <label className="block">
            <span className="field-label">Additional seats</span>
            <input
              className="input-field"
              type="number"
              min="1"
              max="1000000"
              step="1"
              required
              disabled={busy}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
            />
          </label>

          <div className="flex gap-3">
            <button className="btn-primary" disabled={busy}>
              Add seats
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setSeatEvent(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <Loading />
      ) : events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          message="Create an event to get started."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {["Event", "Date", "Price", "Seats", "Actions"].map(
                  (heading) => (
                    <th key={heading} className="p-4">{heading}</th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-t border-slate-100">
                  <td className="p-4">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-xs text-slate-500">
                      {event.eventCode} · {event.venue}
                    </p>
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {formatDate(event.dateTime)}
                  </td>

                  <td className="p-4">
                    {formatPrice(event.ticketPrice)}
                  </td>

                  <td className="p-4 whitespace-nowrap">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>

                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        className="btn-secondary"
                        disabled={busy}
                        onClick={() => openEdit(event)}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        className="btn-secondary whitespace-nowrap"
                        disabled={busy}
                        onClick={() => {
                          setShowForm(false);
                          setSeatEvent(event);
                          setSeats("1");
                          setError("");
                        }}
                      >
                        <Plus size={14} />
                        Add Seats
                      </button>

                      <button
                        className="btn-danger"
                        disabled={busy}
                        aria-label={`Delete ${event.name}`}
                        onClick={() => handleDelete(event)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}