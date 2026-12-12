import axios from "axios";

let csrfToken: string | null = null;

export const setCsrfToken = (
  token: string | null
) => {
  csrfToken = token;
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();

  const isMutation = [
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
  ].includes(method || "");

  if (isMutation && csrfToken) {
    config.headers.set("X-CSRF-Token", csrfToken);
  }

  return config;
});

export const getErrorMessage = (
  error: unknown
): string => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      "Unable to complete the request. Please try again."
    );
  }

  return "An unexpected error occurred.";
};

export const isUnauthorized = (
  error: unknown
): boolean =>
  axios.isAxiosError(error) &&
  error.response?.status === 401;