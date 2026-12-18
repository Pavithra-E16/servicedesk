import { get, p, download } from './http';

export const reportApi = {
  dashboard: (projectId, filter) => get(`${p(projectId)}/dashboard`, filter),
  tickets: (projectId, params) => get(`${p(projectId)}/reports/tickets`, params),
  worklogs: (projectId, params) => get(`${p(projectId)}/reports/worklogs`, params),
  workload: (projectId, filter) => get(`${p(projectId)}/reports/developer-workload`, filter),
  centralized: () => get('/reports/centralized'),
  exportProject: (projectId, report, params, format) =>
    download(`${p(projectId)}/reports/${report}`, { ...params, format }, `${report}.${format}`),
  exportCentralized: (format) => download('/reports/centralized', { format }, `projects.${format}`),
};
