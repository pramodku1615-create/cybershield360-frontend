import axios from 'axios';
import { readSession } from '../utils/session';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});
axiosInstance.interceptors.request.use(config => {
  if (!config.skipAuth) {
    const session = readSession();
    if (session) config.headers.Authorization = 'Bearer ' + session.token;
  }
  return config;
});
axiosInstance.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.skipAuth) {
      window.dispatchEvent(new Event('cybershield:session-expired'));
    }
    return Promise.reject(error);
  }
);
export default axiosInstance;
