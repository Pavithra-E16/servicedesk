import { get, post, put, del, p } from './http';

export const worklogApi = {
  forTicket: (projectId, ticketId, params) => get(`${p(projectId)}/tickets/${ticketId}/worklogs`, params),
  forDeveloper: (projectId, developerId, params) => get(`${p(projectId)}/developers/${developerId}/worklogs`, params),
  forProject: (projectId, params) => get(`${p(projectId)}/worklogs`, params),
  add: (projectId, ticketId, body) => post(`${p(projectId)}/tickets/${ticketId}/worklogs`, body),
  update: (projectId, id, body) => put(`${p(projectId)}/worklogs/${id}`, body),
  remove: (projectId, id) => del(`${p(projectId)}/worklogs/${id}`),
};
