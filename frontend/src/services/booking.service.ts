import type { ApiResponse, Booking } from "../types";
import { api } from "./api";

export const bookingService = {
  async bookTickets(eventId: string, tickets: number) {
    const response = await api.post<ApiResponse<Booking>>(
      `/events/${eventId}/book`,
      { tickets }
    );

    return response.data.data;
  },

  async getMyBookings() {
    const response = await api.get<ApiResponse<Booking[]>>(
      "/bookings/me"
    );

    return response.data.data;
  },

  async cancelBooking(bookingId: string) {
    const response = await api.post<ApiResponse<Booking>>(
      `/bookings/${bookingId}/cancel`
    );

    return response.data.data;
  },
};