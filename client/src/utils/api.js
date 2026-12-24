import axios from "axios";
import { message } from "antd";
import { clearSession } from "./session";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000" });

// Token is attached to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Session expired or account blocked: back to the login page
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      clearSession();
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export const errorText = (error) =>
  error.response?.data?.message ||
  (error.request ? "Cannot reach the server. Check that the server is running" : "Something went wrong");

// Runs a request and shows its result message. Returns undefined on failure.
export const run = async (request, successText) => {
  try {
    const { data } = await request;
    if (successText !== false) message.success(successText || data.message);
    return data;
  } catch (error) {
    message.error(errorText(error));
  }
};

export const downloadFile = async (url, filename) => {
  try {
    const { data } = await api.get(url, { responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    message.error("The document could not be downloaded");
  }
};

export default api;
