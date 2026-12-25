import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
  withCredentials: true,
  timeout: 20000,
});

let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // A failed sign-in is also a 401, but there is no session to expire yet.
    if (error.response?.status === 401 && error.config?.url !== "/auth/login") {
      onSessionExpired();
    }

    return Promise.reject(error);
  },
);

export function getErrorMessage(error) {
  const response = error?.response;

  if (!response) {
    return "Cannot reach the server. Check your connection and try again.";
  }

  return (
    response.data?.errors?.[0]?.msg ||
    response.data?.message ||
    "Something went wrong. Please try again."
  );
}

export default api;
