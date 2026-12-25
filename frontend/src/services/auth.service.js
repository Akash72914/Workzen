import api from "./api";

export const getProfile = async () => (await api.get("/auth/profile")).user;

export const login = async (credentials) =>
  (await api.post("/auth/login", credentials)).user;

export const register = (details) => api.post("/auth/register", details);

export const logout = () => api.post("/auth/logout");

export const updateProfile = async (changes) =>
  (await api.patch("/auth/profile", changes)).user;

export const changePassword = (passwords) =>
  api.patch("/auth/password", passwords);
