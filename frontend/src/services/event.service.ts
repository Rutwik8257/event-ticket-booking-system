import { api } from "./api";

import type {
    ApiResponse,
    Event,
    EventFilters,
    EventInput,
} from "../types";

export const eventService = {
  async getEvents() {
    const response = await api.get<ApiResponse<Event[]>>(
      "/events"
    );

    return response.data.data;
  },

  async searchEvents(filters: EventFilters) {
    const response = await api.get<ApiResponse<Event[]>>(
      "/events/search",
      { params: filters }
    );

    return response.data.data;
  },

  async createEvent(input: EventInput) {
    const response = await api.post<ApiResponse<Event>>(
      "/events",
      input
    );

    return response.data.data;
  },

  async updateEvent(
    id: string,
    input: Partial<Omit<EventInput, "seatsAvailable">>
  ) {
    const response = await api.put<ApiResponse<Event>>(
      `/events/${id}`,
      input
    );

    return response.data.data;
  },

  async deleteEvent(id: string) {
    await api.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number) {
    const response = await api.post<ApiResponse<Event>>(
      `/events/${id}/add-seats`,
      { seats }
    );

    return response.data.data;
  },
};