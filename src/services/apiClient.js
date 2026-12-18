import { API_BASE_URL } from '../constants/config';
import axios, { AxiosError } from 'axios';

import { tokenStore } from './tokenStore';

export const baseURL = API_BASE_URL;
export const apiClient = axios.create({ baseURL });

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.access();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // The backend rejects an X-Project-Id that differs from the project in the URL, so the header is
  // derived from the URL itself. Requests that are not project-specific carry no header.
  const match = /^\/projects\/(\d+)(\/|$)/.exec(config.url ?? '');
  if (match) config.headers['X-Project-Id'] = match[1];
  return config;
});

// Refresh tokens rotate and replaying an old one ends the session, so only one refresh may be in flight.
let refreshing = null;

export function refreshSession() {
  refreshing ??= (async () => {
    const refreshToken = tokenStore.refresh();
    if (!refreshToken) throw new Error('No session');
    try {
      const { data } = await apiClient.post('/auth/refresh', { refreshToken });
      tokenStore.set(data.accessToken, data.refreshToken);
      return data.accessToken;
    } catch (error) {
      // A network failure is not proof that the token is bad; keep it so the user can retry.
      if (error.response) tokenStore.clear();
      throw error;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

apiClient.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isCredentialCall = config?.url === '/auth/login' || config?.url === '/auth/refresh';
  if (error.response?.status === 401 && config && !config.retried && !isCredentialCall) {
    config.retried = true;
    try {
      await refreshSession();
    } catch {
      if (!tokenStore.refresh()) onSessionExpired();
      throw error;
    }
    return apiClient(config);
  }
  throw error;
});

/** Turns any failure into a message safe to show to the user. */
export function errorMessage(error) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data;
    if (body?.message) {
      const fields = body.details?.map((d) => `${d.field} ${d.message}`).join('; ');
      return fields ? `${body.message}: ${fields}` : body.message;
    }
    if (!error.response) return 'Cannot reach the server. Check that the backend is running.';
    return `Request failed (${error.response.status})`;
  }
  return error instanceof Error ? error.message : 'Something went wrong';
}
