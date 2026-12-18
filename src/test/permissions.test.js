import { visibleMenu } from '../config/menu';
import { effectivePermissions, ticketActions } from '../utils/permissions';
import { fileError, reopenSchema, worklogSchema, incidentSchema } from '../validation/schemas';
import { abc, GLOBAL, me, orgi, PERMISSIONS, ticket } from './fakeApi';
const labels = (granted) => visibleMenu(new Set(granted), 1).flatMap((g) => (g.items ?? [g]).map((i) => i.label));
describe('permission-based menus', () => {
  it('super admin gets central administration', () => {
    const items = labels([...GLOBAL, ...PERMISSIONS.PROJECT_ADMIN]);
    expect(items).toEqual(
      expect.arrayContaining(['Global Dashboard', 'Project Management', 'User Management', 'Role Management', 'Permissions', 'Audit Logs']),
    );
  });
  it('project admin gets project management but no central administration', () => {
    const items = labels(PERMISSIONS.PROJECT_ADMIN);
    expect(items).toEqual(expect.arrayContaining(['Project Members', 'Project Roles', 'Reports', 'All Tickets']));
    expect(items).not.toContain('User Management');
  });
  it('business user can create and see own tickets only', () => {
    const items = labels(PERMISSIONS.BUSINESS_USER);
    expect(items).toEqual([
      'Dashboard',
      'My Tickets',
      'Incidents',
      'Problems',
      'Enhancements',
      'Customers',
      'Application Groups',
      'Applications',
      'Notifications',
      'Profile',
    ]);
  });
  it('developer gets assignment and worklog views, but cannot create tickets', () => {
    const items = labels(PERMISSIONS.DEVELOPER);
    expect(items).toEqual(expect.arrayContaining(['All Tickets', 'Unassigned Tickets', 'My Assigned Tickets', 'Worklogs']));
    expect(items).not.toContain('Create Incident');
    expect(items).toContain('Incidents');
    expect(items).not.toContain('Reports');
  });
  it('permissions follow the selected project', () => {
    const user = me([
      [orgi, 'PROJECT_ADMIN'],
      [abc, 'BUSINESS_USER'],
    ]);
    expect(effectivePermissions(user, 1).has('MEMBER_MANAGE')).toBe(true);
    expect(effectivePermissions(user, 2).has('MEMBER_MANAGE')).toBe(false);
  });
});
describe('workflow actions', () => {
  const dev = new Set(PERMISSIONS.DEVELOPER);
  it('offers actions that match the ticket state', () => {
    expect(ticketActions(ticket(), dev, 7)).toMatchObject({
      assignToMe: true,
      assign: true,
      startWork: false,
      resolve: false,
      reopen: false,
    });
    const assigned = ticket({ status: 'ASSIGNED', assignedTo: { id: 7, name: 'Sam' } });
    expect(ticketActions(assigned, dev, 7)).toMatchObject({ reassign: true, startWork: true, assign: false });
    expect(ticketActions(ticket({ status: 'IN_PROGRESS' }), dev, 7)).toMatchObject({ resolve: true });
  });
  it('offers reopen on RESOLVED without judging the deadline, and never on CLOSED', () => {
    const owner = new Set(PERMISSIONS.BUSINESS_USER);
    const expired = ticket({ status: 'RESOLVED', autoCloseDate: '2000-01-01T00:00:00Z' });
    expect(ticketActions(expired, owner, 7).reopen).toBe(true);
    expect(ticketActions(expired, owner, 99).reopen).toBe(false);
    expect(ticketActions(ticket({ status: 'CLOSED' }), new Set(PERMISSIONS.PROJECT_ADMIN), 7)).toMatchObject({
      reopen: false,
      edit: false,
      assign: false,
    });
  });
});
describe('validation', () => {
  it('requires a reopen reason', () => {
    expect(reopenSchema.safeParse({ reason: '   ' }).success).toBe(false);
  });
  it('checks worklog times and dates', () => {
    const base = { workDate: '2026-12-08', startTime: '22:00', endTime: '01:00', description: 'x' };
    expect(worklogSchema('2026-12-08', false).safeParse(base).success).toBe(false);
    expect(worklogSchema('2026-12-08', true).safeParse(base).success).toBe(true);
    expect(worklogSchema('2026-12-07', true).safeParse(base).success).toBe(false);
  });
  it('rejects future incident dates and bad numbers', () => {
    const result = incidentSchema('2026-12-08').safeParse({
      date: '2026-12-09',
      summary: 's',
      description: 'd',
      usersImpacted: '-1',
      priority: '',
    });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(['date', 'usersImpacted', 'priority']);
  });
  it('rejects unsupported and oversized files', () => {
    expect(fileError(new File(['x'], 'run.exe'))).toMatch('not allowed');
    expect(fileError(new File([new Uint8Array(11 * 1024 * 1024)], 'big.log'))).toMatch('10 MB');
    expect(fileError(new File(['x'], 'ok.log'))).toBeNull();
  });
});

describe('developers limited to their support groups', () => {
  it('get the staff ticket pages, not the business user ones', () => {
    const items = visibleMenu(new Set(['TICKET_VIEW_GROUP']), 1).flatMap((e) => e.items ?? [e]).map((i) => i.label);
    expect(items).toEqual(expect.arrayContaining(['All Tickets', 'Incidents', 'Problems', 'Enhancements']));
    expect(items).not.toContain('My Tickets');
  });
});

describe('customer section name', () => {
  const names = (granted) => visibleMenu(new Set(granted), 1).map((e) => e.label);
  it('is "Applications" unless the user can add or edit customers', () => {
    expect(names(['CUSTOMER_VIEW', 'APPLICATION_VIEW'])).toContain('Applications');
    expect(names(['CUSTOMER_VIEW', 'APPLICATION_VIEW'])).not.toContain('Customer Management');
    expect(names(['CUSTOMER_VIEW', 'CUSTOMER_UPDATE'])).toContain('Customer Management');
  });
});
