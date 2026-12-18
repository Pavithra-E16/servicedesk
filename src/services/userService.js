import { get, post, put, patch, del } from './http';

export const userApi = {
  search: (params) => get('/users', params),
  create: (body) => post('/users', body),
  update: (id, body) => put(`/users/${id}`, body),
  remove: (id) => del(`/users/${id}`),
  setStatus: (id, active) => patch(`/users/${id}/status`, { active }),
  projects: (id) => get(`/users/${id}/projects`),
  setGlobalRoles: (id, roles) => put(`/users/${id}/global-roles`, { roles }),
};
