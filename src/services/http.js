// Request helpers shared by the service files. Nothing is called unless the backend exposes it.
import { apiClient } from './apiClient';

export const get = (url, params) => apiClient.get(url, { params }).then((r) => r.data);
export const post = (url, body) => apiClient.post(url, body).then((r) => r.data);
export const put = (url, body) => apiClient.put(url, body).then((r) => r.data);
export const patch = (url, body) => apiClient.patch(url, body).then((r) => r.data);
export const del = (url) => apiClient.delete(url).then((r) => r.data);
export const p = (projectId) => `/projects/${projectId}`;

/** Authenticated file download; the server's Content-Disposition name wins when present. */
export async function download(url, params, fallbackName) {
  const response = await apiClient.get(url, { params, responseType: 'blob' });
  const header = String(response.headers['content-disposition'] ?? '');
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  const plain = /filename="?([^";]+)"?/i.exec(header)?.[1];
  const href = URL.createObjectURL(response.data);
  const link = Object.assign(document.createElement('a'), {
    href,
    download: encoded ? decodeURIComponent(encoded) : plain?.startsWith('=?') ? fallbackName : (plain ?? fallbackName),
  });
  link.click();
  URL.revokeObjectURL(href);
}

