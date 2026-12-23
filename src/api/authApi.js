import apiClient from "./client";

export const registerUser = (payload) =>
  apiClient.post("/api/users/register", payload).then((r) => r.data);

export const loginUser = (payload) =>
  apiClient.post("/api/users/login", payload).then((r) => r.data);

export const getCurrentUser = () =>
  apiClient.get("/api/users/me").then((r) => r.data);

export const verifyEmailCode = (payload) =>
  apiClient.post("/api/users/verify-email", payload).then((r) => r.data);

export const resendVerificationEmail = (payload) =>
  apiClient.post("/api/users/resend-email", payload).then((r) => r.data);
