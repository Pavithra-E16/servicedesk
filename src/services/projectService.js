import { get, post, put, patch, del, p } from './http';

export const projectApi = {
  search: (params) => get('/projects', params),
  get: (id) => get(p(id)),
  create: (body) => post('/projects', body),
  update: (id, body) => put(p(id), body),
  remove: (id) => del(p(id)),
  setStatus: (id, status) => patch(`${p(id)}/status`, { status }),
};
