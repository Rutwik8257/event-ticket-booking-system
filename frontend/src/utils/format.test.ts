import { describe, it, expect } from "vitest";

import {
  formatPrice,
  hasStarted,
  canBookEvent,
} from "./format";

const futureDate = "2099-01-01T10:00:00Z";
const pastDate = "2020-01-01T10:00:00Z";

describe("Price formatting", () => {
  it("converts paise into rupees", () => {
    expect(formatPrice(50000)).toBe("₹500.00");
  });

  it("formats fractional rupee amounts", () => {
    expect(formatPrice(5050)).toBe("₹50.50");
  });

  it("formats free tickets", () => {
    expect(formatPrice(0)).toBe("₹0.00");
  });
});

describe("Event availability", () => {
  it("identifies past events", () => {
    expect(hasStarted(pastDate)).toBe(true);
  });

  it("identifies upcoming events", () => {
    expect(hasStarted(futureDate)).toBe(false);
  });

  it("allows booking when seats are available", () => {
    expect(
      canBookEvent({
        dateTime: futureDate,
        seatsAvailable: 10,
      })
    ).toBe(true);
  });

  it("prevents booking sold-out events", () => {
    expect(
      canBookEvent({
        dateTime: futureDate,
        seatsAvailable: 0,
      })
    ).toBe(false);
  });

  it("prevents booking past events", () => {
    expect(
      canBookEvent({
        dateTime: pastDate,
        seatsAvailable: 10,
      })
    ).toBe(false);
  });
});
