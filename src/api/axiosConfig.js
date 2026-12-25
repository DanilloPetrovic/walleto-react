import axios from "axios";

const baseURL =
  process.env.REACT_APP_API_URL || "https://walleto-backend-riko.onrender.com";

const api = axios.create({
  baseURL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("walleto_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      localStorage.removeItem("walleto_token");
      localStorage.removeItem("walleto_user");
    }
    return Promise.reject(error);
  },
);

export default api;
