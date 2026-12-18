import { get, post, put, del, p } from './http';

export const memberApi = {
  list: (projectId) => get(`${p(projectId)}/members`),
  add: (projectId, userId, roles) => post(`${p(projectId)}/members`, { userId, roles }),
  setRoles: (projectId, userId, roles) => put(`${p(projectId)}/members/${userId}/roles`, { roles }),
  remove: (projectId, userId) => del(`${p(projectId)}/members/${userId}`),
};
