import api from "./axiosConfig";

export const registerUser = (payload) => api.post("/auth/register", payload);
export const loginUser = (payload) => api.post("/auth/login", payload);
export const verifyEmailCode = (payload) =>
  api.post("/auth/verify-email", payload);
export const resendEmailCode = (payload) =>
  api.post("/auth/resend-email", payload);
export const fetchCurrentUser = () => api.get("/auth/me");
