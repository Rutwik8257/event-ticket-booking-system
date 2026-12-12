import { api, setCsrfToken } from "./api";

import type {
    ApiResponse,
    LoginInput,
    RegisterInput,
    User,
} from "../types";

export const authService = {
  async register(input: RegisterInput) {
    const response = await api.post<ApiResponse<User>>(
      "/auth/register",
      input
    );

    return response.data.data;
  },

  async login(input: LoginInput) {
    const response = await api.post<ApiResponse<User>>(
      "/auth/login",
      input
    );

    return response.data.data;
  },

  async getCurrentUser() {
    const response = await api.get<ApiResponse<User>>(
      "/auth/me"
    );

    return response.data.data;
  },

  async refreshCsrfToken() {
    const response = await api.get<
      ApiResponse<{ csrfToken: string }>
    >("/auth/csrf-token");

    setCsrfToken(response.data.data.csrfToken);
  },

  async logout() {
    await api.post("/auth/logout");
    setCsrfToken(null);
  },
};