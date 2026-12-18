import { get, post, put, patch, del, p } from './http';

export const ticketApi = {
  search: (projectId, params) => get(`${p(projectId)}/tickets`, params),
  get: (projectId, id) => get(`${p(projectId)}/tickets/${id}`),
  createIncident: (projectId, body) => post(`${p(projectId)}/incidents`, body),
  createProblem: (projectId, body) => post(`${p(projectId)}/problems`, body),
  createEnhancement: (projectId, body) => post(`${p(projectId)}/enhancements`, body),
  update: (projectId, id, body) => put(`${p(projectId)}/tickets/${id}`, body),
  remove: (projectId, id) => del(`${p(projectId)}/tickets/${id}`),
  /**
   * Active groups selectable on the ticket form, each with its customer, the caller's own customerUserId and
   * its active applications. Needs only a ticket create/update permission, not CUSTOMER_VIEW or APPLICATION_VIEW.
   */
  formOptions: (projectId) => get(`${p(projectId)}/ticket-form/application-options`),
  /** Active support team of the ticket's application group. */
  supportTeam: (projectId, id) => get(`${p(projectId)}/tickets/${id}/support-team`),
  history: (projectId, id) => get(`${p(projectId)}/tickets/${id}/history`),
  assignments: (projectId, id) => get(`${p(projectId)}/tickets/${id}/assignments`),
  assign: (projectId, id, body) => post(`${p(projectId)}/tickets/${id}/assign`, body),
  reassign: (projectId, id, body) => post(`${p(projectId)}/tickets/${id}/reassign`, body),
  startWork: (projectId, id) => patch(`${p(projectId)}/tickets/${id}/status`, { status: 'IN_PROGRESS' }),
  resolve: (projectId, id, comments) => post(`${p(projectId)}/tickets/${id}/resolve`, { comments }),
  reopen: (projectId, id, reason) => post(`${p(projectId)}/tickets/${id}/reopen`, { reason }),
};
