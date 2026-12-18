import { get } from './http';

export const auditApi = { list: (params) => get('/audit-logs', { sort: 'id,desc', ...params }) };
