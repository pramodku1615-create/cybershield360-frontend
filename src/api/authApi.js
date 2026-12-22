import axiosInstance from './axiosInstance';

function unwrap(response) {
  const body = response.data;
  if (body?.success === false) throw new Error(body.message || 'Request failed.');
  return body?.data ?? body;
}
export async function loginRequest(credentials) {
  return unwrap(await axiosInstance.post('/auth/login', credentials, { skipAuth: true }));
}
export async function registerRequest(fields) {
  return unwrap(await axiosInstance.post('/auth/register', fields, { skipAuth: true }));
}
export function apiError(error) {
  const status = error.response?.status;
  const message = error.response?.data?.message;
  if (status === 401) return 'Incorrect username or password.';
  if (status === 403) return 'Access denied by the server.';
  if (status === 409) return typeof message === 'string' ? message : 'Username or email is already registered.';
  if (typeof message === 'string' && message.trim()) return message;
  if (error.code === 'ECONNABORTED') return 'Request timed out. Check the Spring Boot server.';
  if (error.code === 'ERR_NETWORK') return 'Cannot reach Spring Boot. Check port 8080 and CORS settings.';
  return error.message || 'Something went wrong. Please try again.';
}
