import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Event } from "../../types";
import EventCard from "./EventCard.tsx";

const event: Event = {
  id: "event-1",
  eventCode: "TECH001",
  name: "Technology Conference",
  venue: "Hyderabad",
  category: "Technology",
  dateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 50000,
  totalSeats: 10,
  seatsAvailable: 5,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("EventCard", () => {
  it("displays event details and available seats", () => {
    render(<EventCard event={event} onBook={vi.fn()} />);

    expect(
      screen.getByText("Technology Conference")
    ).toBeInTheDocument();

    expect(screen.getByText("5 seats left")).toBeInTheDocument();
  });

  it("disables booking for sold-out events", () => {
    render(
      <EventCard
        event={{ ...event, seatsAvailable: 0 }}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: "Sold out" })
    ).toBeDisabled();
  });

  it("disables booking for past events", () => {
    render(
      <EventCard
        event={{
          ...event,
          dateTime: "2020-01-01T00:00:00Z",
        }}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: "Event started" })
    ).toBeDisabled();
  });

  it("passes the selected event to the booking handler", async () => {
    const onBook = vi.fn();

    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Book tickets" })
    );

    expect(onBook).toHaveBeenCalledWith(event);
  });
});