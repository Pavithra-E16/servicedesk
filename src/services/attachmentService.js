import { apiClient } from './apiClient';
import { get, del, p, download } from './http';

export const attachmentApi = {
  list: (projectId, ticketId) => get(`${p(projectId)}/tickets/${ticketId}/attachments`),
  upload: (projectId, ticketId, file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post(`${p(projectId)}/tickets/${ticketId}/attachments`, form, {
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded * 100) / e.total)),
      })
      .then((r) => r.data);
  },
  download: (projectId, a) => download(`${p(projectId)}/attachments/${a.id}/download`, undefined, a.fileName),
  remove: (projectId, id) => del(`${p(projectId)}/attachments/${id}`),
};
