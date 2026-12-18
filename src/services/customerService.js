// Phase 2: customers, customer users, applications, application groups and support teams.
import { get, post, put, patch, del, p } from './http';

const customers = (pid) => `${p(pid)}/customers`;
const apps = (pid) => `${p(pid)}/applications`;
const group = (pid, gid) => `${p(pid)}/application-groups/${gid}`;

/**
 * Customers are the project's business users and appear automatically when a user gets the BUSINESS_USER
 * role, so there is no create, status or customer-user write call. Only description, phone and address can be edited.
 */
export const customerApi = {
  /** Each item carries userId, username, fullName, groupCount and applicationCount. */
  search: (pid, params) => get(customers(pid), params),
  /** Customer with its user, groups (each with applications and support team) and counts. */
  get: (pid, id) => get(`${customers(pid)}/${id}`),
  update: (pid, id, body) => put(`${customers(pid)}/${id}`, body),

  /** Existing users eligible for the support team. */
  searchUsers: (pid, params) => get(`${p(pid)}/users/search`, params),

  /** Groups assigned to this business user (paged GroupResponse items). */
  groups: (pid, id, params) => get(`${customers(pid)}/${id}/application-groups`, params),
  /** Assigns several existing groups to this user. */
  assignGroups: (pid, id, groupIds) => post(`${customers(pid)}/${id}/application-groups`, { groupIds }),
  unassignGroup: (pid, id, groupId) => del(`${customers(pid)}/${id}/application-groups/${groupId}`),
};

export const applicationApi = {
  search: (pid, params) => get(apps(pid), params),
  get: (pid, id) => get(`${apps(pid)}/${id}`),
  create: (pid, body) => post(apps(pid), body),
  update: (pid, id, body) => put(`${apps(pid)}/${id}`, body),
  setStatus: (pid, id, status) => patch(`${apps(pid)}/${id}/status`, { status }),
};

export const groupApi = {
  /** Groups are project level. body: {groupName, groupCode, description, customerIds?}. */
  search: (pid, params) => get(`${p(pid)}/application-groups`, params),
  create: (pid, body) => post(`${p(pid)}/application-groups`, body),
  get: (pid, gid) => get(group(pid, gid)),
  update: (pid, gid, body) => put(group(pid, gid), body),
  setStatus: (pid, gid, status) => patch(`${group(pid, gid)}/status`, { status }),

  /** Business users a group is assigned to. */
  customers: (pid, gid, includeInactive = false) => get(`${group(pid, gid)}/customers`, { includeInactive }),
  assignCustomers: (pid, gid, customerIds) => post(`${group(pid, gid)}/customers`, { customerIds }),
  unassignCustomer: (pid, gid, customerId) => del(`${group(pid, gid)}/customers/${customerId}`),

  /** Applications in a group (active links only unless includeInactive). */
  applications: (pid, gid) => get(`${group(pid, gid)}/applications`),
  addApplications: (pid, gid, applicationIds) => post(`${group(pid, gid)}/applications`, { applicationIds }),
  removeApplication: (pid, gid, associationId) => del(`${group(pid, gid)}/applications/${associationId}`),

  addSupport: (pid, gid, members) => post(`${group(pid, gid)}/support-members`, { members }),
  setSupportRole: (pid, gid, memberId, supportRole) => put(`${group(pid, gid)}/support-members/${memberId}`, { supportRole }),
  removeSupport: (pid, gid, memberId) => del(`${group(pid, gid)}/support-members/${memberId}`),

  /** Every group a support user belongs to in the project. */
  assignmentsOf: (pid, userId) => get(`${p(pid)}/support-users/${userId}/application-groups`),
};
