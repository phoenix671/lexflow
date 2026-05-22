import axios from 'axios';

export const BACKEND_URL = 'https://phx8nix-lexflow-backend.hf.space';

const api = axios.create({
  baseURL: BACKEND_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lexflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lexflow_token');
      localStorage.removeItem('lexflow_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
