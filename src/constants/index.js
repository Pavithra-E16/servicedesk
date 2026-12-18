export const APP_NAME = 'Service Desk';
export const TICKET_TYPES = ['INCIDENT', 'PROBLEM', 'ENHANCEMENT'];
export const TICKET_STATUSES = ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
export const PRIORITIES = ['P1', 'P2', 'P3'];

export const STATUS_COLORS = {
  NEW: '#e63946',
  ASSIGNED: '#8a5a66',
  IN_PROGRESS: '#c97a0a',
  RESOLVED: '#2e8b64',
  CLOSED: '#6b7280',
};
export const PRIORITY_COLORS = { P1: '#c8102e', P2: '#e8636d', P3: '#7d828d' };

// Mirrors the backend defaults (app.attachments.*). The server re-validates every upload; update
// these if ATTACHMENT_MAX_SIZE or the allowed extensions are changed there.
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'gif', 'txt', 'log', 'csv', 'docx', 'xlsx', 'pptx', 'zip'];

export const PERMISSION_GROUPS = [
  ['User Management', (c) => c.startsWith('USER_')],
  ['Customer Management', (c) => c.startsWith('CUSTOMER_')],
  ['Applications and Groups', (c) => c.startsWith('APPLICATION_')],
  ['Project Management', (c) => c.startsWith('PROJECT_') || c.startsWith('MEMBER_')],
  ['Assignment Management', (c) => c.startsWith('TICKET_ASSIGN') || c === 'TICKET_BE_ASSIGNED'],
  ['Ticket Management', (c) => c.startsWith('TICKET_')],
  ['Worklog Management', (c) => c.startsWith('WORKLOG_')],
  ['Attachment Management', (c) => c.startsWith('ATTACHMENT_')],
  ['Reporting', (c) => c.startsWith('REPORT_') || c.startsWith('DASHBOARD_')],
  ['Administration', () => true],
];
