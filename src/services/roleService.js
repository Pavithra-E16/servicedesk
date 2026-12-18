import { get, post, put, del } from './http';

export const roleApi = {
  list: () => get('/roles'),
  create: (body) => post('/roles', body),
  update: (id, body) => put(`/roles/${id}`, body),
  remove: (id) => del(`/roles/${id}`),
  /** Codes the role holds now. */
  assigned: (id) => get(`/roles/${id}/permissions`),
  /** Modules, actions, advanced permissions and what the role holds. */
  matrix: (roleId) => get('/permissions/matrix', { roleId }),
  /** Replaces the role's permissions with exactly `permissionCodes`; returns the saved matrix. */
  saveMatrix: (body) => put('/permissions/matrix', body),
};
