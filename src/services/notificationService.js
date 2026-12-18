import { get, patch } from './http';

export const notificationApi = {
  list: (params) => get('/notifications', params),
  unread: (params) => get('/notifications/unread', params),
  markRead: (id) => patch(`/notifications/${id}/read`),
  markAllRead: () => patch('/notifications/read-all'),
};
