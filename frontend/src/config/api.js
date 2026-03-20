import axios from 'axios';

/**
 * API base URL from Vite env (see .env.example).
 * Falls back to localhost:5000/api for local dev.
 */
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL,
});

/** Attach JWT; do not force JSON for FormData (multipart needs browser-set boundary) */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});
