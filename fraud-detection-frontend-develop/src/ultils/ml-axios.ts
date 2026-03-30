import axios from "axios";
import { ML_API_BASE_URL } from "./constants";

const mlApi = axios.create({
  baseURL: ML_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

mlApi.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${localStorage.getItem("access_token")}`;
  return config;
});

mlApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default mlApi;
