// A fake HTTP adapter: tests run the real services, interceptors, slices and screens.
import { render } from '@testing-library/react';
import { AxiosError } from 'axios';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { apiClient } from '../services/apiClient';
import { tokenStore } from '../services/tokenStore';
import { createStore } from '../store';
export class HttpError {
  constructor(status, message) {
    this.status = status;
    this.message = message;
  }
}
export const page = (content) => ({ content, page: 0, size: 10, totalElements: content.length, totalPages: 1 });
export function fakeApi(routes) {
  const calls = [];
  apiClient.defaults.adapter = async (config) => {
    const call = {
      method: config.method.toUpperCase(),
      url: config.url,
      params: config.params,
      headers: { ...config.headers },
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    };
    calls.push(call);
    const handler = routes[`${call.method} ${call.url}`];
    const response = (status, data) => ({ status, statusText: '', headers: {}, config, data });
    const fail = (status, message) => {
      throw new AxiosError(message, 'ERR', config, null, response(status, { status, errorCode: 'X', message }));
    };
    if (!handler) fail(404, `No fake route for ${call.method} ${call.url}`);
    const result = handler(call);
    if (result instanceof HttpError) fail(result.status, result.message);
    return response(200, result);
  };
  return { calls, find: (method, url) => calls.filter((c) => c.method === method && c.url === url) };
}
export const project = (id, code) => ({
  id,
  code,
  name: `${code} Platform`,
  description: null,
  status: 'ACTIVE',
  timeZone: 'UTC',
  allowOvernightWorklogs: false,
  createdBy: 1,
  createdDate: '2026-12-01T00:00:00Z',
  updatedBy: null,
  updatedDate: null,
});
export const PERMISSIONS = {
  PROJECT_ADMIN: [
    'CUSTOMER_VIEW', 'APPLICATION_VIEW', 'APPLICATION_GROUP_VIEW', 'CUSTOMER_UPDATE', 'APPLICATION_CREATE', 'APPLICATION_UPDATE', 'APPLICATION_GROUP_CREATE', 'APPLICATION_GROUP_UPDATE', 'APPLICATION_GROUP_CUSTOMER_MANAGE', 'APPLICATION_GROUP_APPLICATION_MANAGE', 'APPLICATION_GROUP_SUPPORT_VIEW', 'APPLICATION_GROUP_SUPPORT_ADD', 'APPLICATION_GROUP_SUPPORT_UPDATE', 'APPLICATION_GROUP_SUPPORT_REMOVE',
    'PROJECT_VIEW',
    'PROJECT_CONFIGURE',
    'MEMBER_VIEW',
    'MEMBER_MANAGE',
    'TICKET_VIEW_ALL',
    'TICKET_VIEW_OWN',
    'TICKET_ASSIGN_SELF',
    'TICKET_ASSIGN_OTHERS',
    'TICKET_STATUS_UPDATE',
    'TICKET_RESOLVE',
    'TICKET_REOPEN',
    'TICKET_REOPEN_OWN',
    'WORKLOG_VIEW',
    'WORKLOG_MANAGE_ALL',
    'ATTACHMENT_UPLOAD',
    'ATTACHMENT_DELETE',
    'DASHBOARD_VIEW',
    'REPORT_VIEW',
    'REPORT_EXPORT',
  ],
  BUSINESS_USER: [
    'CUSTOMER_VIEW', 'APPLICATION_VIEW', 'APPLICATION_GROUP_VIEW',
    'PROJECT_VIEW',
    'TICKET_VIEW_OWN',
    'TICKET_CREATE_INCIDENT',
    'TICKET_CREATE_PROBLEM',
    'TICKET_CREATE_ENHANCEMENT',
    'TICKET_UPDATE',
    'TICKET_REOPEN_OWN',
    'ATTACHMENT_UPLOAD',
  ],
  DEVELOPER: [
    'CUSTOMER_VIEW', 'APPLICATION_VIEW', 'APPLICATION_GROUP_VIEW', 'APPLICATION_GROUP_SUPPORT_VIEW',
    'PROJECT_VIEW',
    'MEMBER_VIEW',
    'TICKET_VIEW_GROUP',
    'TICKET_ASSIGN_SELF',
    'TICKET_ASSIGN_OTHERS',
    'TICKET_BE_ASSIGNED',
    'TICKET_STATUS_UPDATE',
    'TICKET_RESOLVE',
    'WORKLOG_CREATE',
    'WORKLOG_VIEW',
    'ATTACHMENT_UPLOAD',
    'DASHBOARD_VIEW',
  ],
};
// A custom role that may raise and edit tickets. The built-in admin roles can only view them.
PERMISSIONS.TICKET_STAFF = [...PERMISSIONS.PROJECT_ADMIN, 'TICKET_CREATE_INCIDENT', 'TICKET_CREATE_PROBLEM', 'TICKET_CREATE_ENHANCEMENT', 'TICKET_UPDATE'];
export const GLOBAL = ['USER_MANAGE', 'PROJECT_MANAGE', 'ROLE_MANAGE', 'PROJECT_ADMIN_ASSIGN', 'REPORT_CENTRALIZED', 'AUDIT_VIEW'];
export const me = (memberships, globalPermissions = []) => ({
  id: 7,
  username: 'sam',
  email: 'sam@example.com',
  fullName: 'Sam Tester',
  globalPermissions,
  projects: memberships.map(([p, role]) => ({
    projectId: p.id,
    projectCode: p.code,
    projectName: p.name,
    roles: [role],
    permissions: PERMISSIONS[role],
  })),
});
export const ticket = (over = {}) => ({
  id: 5,
  ticketNumber: 'T3-ORGI-20261208',
  projectId: 1,
  type: 'INCIDENT',
  summary: 'Login fails',
  description: 'HTTP 500',
  status: 'NEW',
  assignedTo: null,
  createdBy: { id: 7, name: 'Sam Tester' },
  createdDate: '2026-12-08T08:00:00Z',
  updatedBy: null,
  updatedDate: null,
  resolvedBy: null,
  resolvedDate: null,
  autoCloseDate: null,
  closedDate: null,
  reopenedBy: null,
  reopenedDate: null,
  reopenReason: null,
  totalHours: 0,
  details: { incidentDate: '2026-12-08', usersImpacted: 3, priority: 'P1' },
  ...over,
});
export const orgi = project(1, 'ORGI');
export const abc = project(2, 'ABC');
/** The routes every signed-in screen needs. */
export const sessionRoutes = (user, projects) => ({
  'POST /auth/login': () => ({ accessToken: 'access-1', refreshToken: 'refresh-1', tokenType: 'Bearer', expiresInSeconds: 900 }),
  'POST /auth/refresh': () => ({ accessToken: 'access-2', refreshToken: 'refresh-2', tokenType: 'Bearer', expiresInSeconds: 900 }),
  'POST /auth/logout': () => '',
  'GET /auth/me': () => user,
  'GET /projects': () => page(projects),
  'GET /notifications/unread': () => page([]),
  'GET /projects/1/customers': () => page([]),
  'GET /projects/2/customers': () => page([]),
});
/** Renders the whole app at a URL, signed in unless signedIn is false. */
export function renderApp(path, { signedIn = true } = {}) {
  tokenStore.clear();
  if (signedIn) tokenStore.set('access-0', 'refresh-0');
  const store = createStore();
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...view };
}
