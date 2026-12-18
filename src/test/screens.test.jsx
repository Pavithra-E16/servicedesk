import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { abc, fakeApi, GLOBAL, HttpError, me, orgi, page, PERMISSIONS, renderApp, sessionRoutes, ticket } from './fakeApi';
const admin = me([[orgi, 'PROJECT_ADMIN']]);
const developer = me([[orgi, 'DEVELOPER']]);
const business = me([
  [orgi, 'BUSINESS_USER'],
  [abc, 'BUSINESS_USER'],
]);
const summary = (t) => ({ ...t, priority: t.details?.priority ?? null });
const detailRoutes = (t) => ({
  'GET /projects/1/tickets/5': () => t,
  'GET /projects/1/tickets/5/history': () => [],
  'GET /projects/1/tickets/5/assignments': () => [],
  'GET /projects/1/members': () => [
    {
      userId: 8,
      username: 'dev2',
      fullName: 'Dee Two',
      email: 'd@x.io',
      active: true,
      roles: [{ role: 'DEVELOPER', assignedBy: 1, assignedDate: '2026-12-01T00:00:00Z' }],
    },
    {
      userId: 9,
      username: 'biz',
      fullName: 'Bea Biz',
      email: 'b@x.io',
      active: true,
      roles: [{ role: 'BUSINESS_USER', assignedBy: 1, assignedDate: '2026-12-01T00:00:00Z' }],
    },
  ],
  'GET /roles': () => [
    { id: 4, code: 'DEVELOPER', name: 'Developer', scope: 'PROJECT', permissions: ['TICKET_BE_ASSIGNED'] },
    { id: 3, code: 'BUSINESS_USER', name: 'Business User', scope: 'PROJECT', permissions: [] },
  ],
});
describe('project context and access', () => {
  it('asks users with several projects to choose, and switching changes the data', async () => {
    const api = fakeApi({
      ...sessionRoutes(business, [orgi, abc]),
      'GET /projects/1/tickets': () => page([summary(ticket())]),
      'GET /projects/2/tickets': () => page([summary(ticket({ id: 9, projectId: 2, ticketNumber: 'T1-ABC-20261208' }))]),
    });
    renderApp('/');
    await userEvent.click(await screen.findByRole('link', { name: /ORGI Platform/ }));
    expect((await screen.findAllByText('T3-ORGI-20261208')).length).toBeGreaterThan(0);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Project' }), '2');
    expect((await screen.findAllByText('T1-ABC-20261208')).length).toBeGreaterThan(0);
    expect(screen.queryByText('T3-ORGI-20261208')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('sd.projectId')).toBe('2');
    expect(api.find('GET', '/projects/2/tickets')[0].headers['X-Project-Id']).toBe('2');
  });
  it.each([['/admin/users'], ['/projects/1/members'], ['/projects/1/reports']])('blocks %s without permission', async (path) => {
    fakeApi(sessionRoutes(business, [orgi, abc]));
    renderApp(path);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });
  it.each([['developer', developer], ['business user', business]])(
    'sends a %s from the central dashboard URL to their project dashboard',
    async (_role, user) => {
      fakeApi({
        ...sessionRoutes(user, [orgi]),
        'GET /projects/1/dashboard': () => ({
          total: 0,
          open: 0,
          inProgress: 0,
          resolved: 0,
          closed: 0,
          assigned: 0,
          unassigned: 0,
          incidents: 0,
          problems: 0,
          enhancements: 0,
          totalWorklogHours: 0,
          byStatus: {},
          byPriority: {},
          byType: {},
          developerWorkload: [],
          createdOverTime: [],
          resolvedOverTime: [],
        }),
        'GET /projects/1/tickets': () => page([]),
        'GET /notifications': () => page([]),
      });
      renderApp('/dashboard');
      expect(await screen.findByRole('heading', { name: 'ORGI Platform dashboard' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Access denied' })).not.toBeInTheDocument();
    },
  );
  it('blocks a project the user cannot access', async () => {
    fakeApi(sessionRoutes(developer, [orgi]));
    renderApp('/projects/99/dashboard');
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });
});
describe('tickets', () => {
  it('explains the ticket tabs and labels history clearly', async () => {
    fakeApi({
      ...sessionRoutes(developer, [orgi]),
      ...detailRoutes(ticket()),
    });
    renderApp('/projects/1/tickets/5');
    expect(await screen.findByText('Choose a tab below to review ticket information and activity.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Ticket History' })).toBeInTheDocument();
  });
  it('creates an incident with backend field names and shows the returned number', async () => {
    const api = fakeApi({
      ...sessionRoutes(me([[orgi, 'TICKET_STAFF']]), [orgi]),
      ...detailRoutes(ticket({ ticketNumber: 'T42-ORGI-20261208' })),
      'POST /projects/1/incidents': () => ticket({ ticketNumber: 'T42-ORGI-20261208' }),
    });
    renderApp('/projects/1/incidents/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Create incident' }));
    expect((await screen.findAllByText('Required')).length).toBeGreaterThan(0);
    expect(api.find('POST', '/projects/1/incidents')).toHaveLength(0);
    await userEvent.type(screen.getByRole('textbox', { name: /Summary/ }), 'Login fails');
    await userEvent.type(screen.getByRole('textbox', { name: /Detailed description/ }), 'HTTP 500');
    await userEvent.type(screen.getByRole('spinbutton', { name: /users impacted/ }), '120');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Priority/ }), 'P1');
    await userEvent.click(screen.getByRole('button', { name: 'Create incident' }));
    expect(await screen.findByRole('heading', { name: 'T42-ORGI-20261208' })).toBeInTheDocument();
    const body = api.find('POST', '/projects/1/incidents')[0].body;
    expect(body).toMatchObject({ summary: 'Login fails', description: 'HTTP 500', usersImpacted: 120, priority: 'P1' });
    expect(body.incidentDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body).not.toHaveProperty('ticketNumber');
  });
  it('sends the date range to the server and searches every column in the browser', async () => {
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      ...detailRoutes(ticket()),
      'GET /projects/1/tickets': () => page([summary(ticket())]),
    });
    renderApp('/projects/1/tickets');
    expect(await screen.findByRole('columnheader', { name: 'Ticket type' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Issue summary' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Reported by' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Assigned developer' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Created date' })).toBeInTheDocument();
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search' }), 'login');
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-01' } });
    await waitFor(() =>
      expect(api.find('GET', '/projects/1/tickets').at(-1).params).toMatchObject({
        createdFrom: '2026-12-01',
        sort: 'createdDate,desc',
      }),
    );
    expect(api.find('GET', '/projects/1/tickets').at(-1).params).not.toHaveProperty('q');
  });
  it('assigns only to eligible developers', async () => {
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      ...detailRoutes(ticket()),
      'POST /projects/1/tickets/5/assign': () => ticket(),
    });
    renderApp('/projects/1/tickets/5');
    await userEvent.click(await screen.findByRole('button', { name: 'Assign' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Developer' }));
    expect(await screen.findByRole('option', { name: 'Dee Two (dev2)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Bea Biz/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: 'Dee Two (dev2)' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/tickets/5/assign')[0]?.body).toEqual({ assigneeId: 8 }));
  });
  it('reassigns through the reassign endpoint', async () => {
    const assigned = ticket({ status: 'ASSIGNED', assignedTo: { id: 7, name: 'Sam Tester' } });
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      ...detailRoutes(assigned),
      'POST /projects/1/tickets/5/reassign': () => assigned,
    });
    renderApp('/projects/1/tickets/5');
    await userEvent.click(await screen.findByRole('button', { name: 'Reassign' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Developer' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dee Two (dev2)' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reassign' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/tickets/5/reassign')).toHaveLength(1));
  });
  it('requires a reopen reason and shows the backend refusal', async () => {
    const resolved = ticket({ status: 'RESOLVED', resolvedDate: '2026-12-01T00:00:00Z', autoCloseDate: '2026-12-02T00:00:00Z' });
    const api = fakeApi({
      ...sessionRoutes(admin, [orgi]),
      ...detailRoutes(resolved),
      'POST /projects/1/tickets/5/reopen': () => new HttpError(409, 'The reopen window has closed or the ticket changed'),
    });
    renderApp('/projects/1/tickets/5');
    await userEvent.click(await screen.findByRole('button', { name: 'Reopen' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reopen' }));
    expect(await within(dialog).findByText('Required')).toBeInTheDocument();
    expect(api.find('POST', '/projects/1/tickets/5/reopen')).toHaveLength(0);
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reopen reason/ }), 'Still failing');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reopen' }));
    expect(await within(dialog).findByText('The reopen window has closed or the ticket changed')).toBeInTheDocument();
  });
  it('adds a worklog without sending hours, and uploads an attachment as multipart', async () => {
    const active = ticket({ status: 'IN_PROGRESS' });
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      ...detailRoutes(active),
      'GET /projects/1/tickets/5/worklogs': () => ({ totalHours: 0, worklogs: page([]) }),
      'POST /projects/1/tickets/5/worklogs': () => ({}),
      'GET /projects/1/tickets/5/attachments': () => [],
      'POST /projects/1/tickets/5/attachments': () => ({}),
    });
    renderApp('/projects/1/tickets/5');
    await userEvent.click(await screen.findByRole('tab', { name: 'Worklogs' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add worklog' }));
    await screen.findByRole('heading', { name: 'Add worklog' });
    const dialog = document.body;
    await userEvent.type(within(dialog).getByLabelText('Start time'), '09:30');
    await userEvent.type(within(dialog).getByLabelText('End time'), '12:00');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Work description' }), 'Analysis');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/tickets/5/worklogs')).toHaveLength(1));
    expect(Object.keys(api.find('POST', '/projects/1/tickets/5/worklogs')[0].body).sort()).toEqual([
      'description',
      'endTime',
      'startTime',
      'workDate',
    ]);
    await userEvent.click(await screen.findByRole('tab', { name: 'Attachments' }));
    await userEvent.upload(await screen.findByTestId('file-input'), new File(['trace'], 'error.log', { type: 'text/plain' }));
    await userEvent.click(screen.getByRole('button', { name: 'Upload 1 file(s)' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/tickets/5/attachments')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/tickets/5/attachments')[0].body.get('file').name).toBe('error.log');
  });
});
describe('notifications and reports', () => {
  const note = {
    id: 3,
    projectId: 1,
    ticketId: 5,
    type: 'TICKET_ASSIGNED',
    message: 'T3-ORGI-20261208 was assigned',
    read: false,
    createdDate: '2026-12-08T08:00:00Z',
    readDate: null,
  };
  it('shows the unread count and marks all as read', async () => {
    const api = fakeApi({
      ...sessionRoutes(developer, [orgi]),
      'GET /notifications/unread': () => page([note]),
      'GET /notifications': () => page([note]),
      'PATCH /notifications/read-all': () => ({ updated: 1 }),
    });
    renderApp('/notifications');
    expect(await screen.findByRole('button', { name: 'Notifications, 1 unread' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await waitFor(() => expect(api.find('PATCH', '/notifications/read-all')).toHaveLength(1));
  });
  it('loads a project report for an authorized user', async () => {
    const api = fakeApi({
      ...sessionRoutes(admin, [orgi]),
      ...detailRoutes(ticket()),
      'GET /projects/1/reports/tickets': () => page([summary(ticket())]),
      'GET /projects/1/reports/developer-workload': () => [{
        developerId: 7,
        developerName: 'Sam Tester',
        openTickets: 2,
        resolvedTickets: 1,
        closedTickets: 0,
        loggedHours: 3,
      }],
    });
    renderApp('/projects/1/reports');
    expect(await screen.findByText('T3-ORGI-20261208')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PDF' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Ticket type' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Issue summary' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Created date' })).toBeInTheDocument();
    expect(api.find('GET', '/projects/1/reports/tickets').length).toBeGreaterThan(0);
    expect(document.querySelector('.stat-grid')).not.toBeInTheDocument();
    expect(document.querySelector('.chart')).not.toBeInTheDocument();
    expect(api.find('GET', '/projects/1/dashboard')).toHaveLength(0);

    await userEvent.selectOptions(screen.getByLabelText('Report'), 'workload');
    await waitFor(() => expect(api.find('GET', '/projects/1/reports/developer-workload')).toHaveLength(1));
    expect(document.querySelector('.chart')).not.toBeInTheDocument();
  });
});
describe('list screens', () => {
  it('opens the create page from the list and returns after saving', async () => {
    const api = fakeApi({
      ...sessionRoutes(me([[orgi, 'TICKET_STAFF']]), [orgi]),
      ...detailRoutes(ticket()),
      'GET /projects/1/incidents': () => page([]),
      'GET /projects/1/tickets': () => page([summary(ticket())]),
      'POST /projects/1/incidents': () => ticket(),
    });
    renderApp('/projects/1/incidents');
    await userEvent.click(await screen.findByRole('button', { name: 'Add Incident' }));
    expect(await screen.findByRole('heading', { name: 'Create incident' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const dialog = document.body;
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Summary/ }), 'Login fails');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Detailed description/ }), 'HTTP 500');
    await userEvent.type(within(dialog).getByRole('spinbutton', { name: /users impacted/ }), '2');
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: /Priority/ }), 'P2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create incident' }));
    expect(await screen.findByRole('heading', { name: 'Incidents' })).toBeInTheDocument();
    expect(api.find('POST', '/projects/1/incidents')).toHaveLength(1);
  });
});

describe('admins only view tickets', () => {
  it('offers no way to add a ticket on the ticket list', async () => {
    fakeApi({
      ...sessionRoutes(admin, [orgi]),
      ...detailRoutes(ticket()),
      'GET /projects/1/tickets': () => page([summary(ticket())]),
    });
    renderApp('/projects/1/tickets');
    await screen.findByText(ticket().summary);
    expect(screen.queryByRole('button', { name: /^Add / })).not.toBeInTheDocument();
  });
});

describe('ticket edit rights', () => {
  const t = { status: 'IN_PROGRESS', createdBy: { id: 99 } };
  it('shows Edit for a business user and hides it for a developer', async () => {
    const { ticketActions } = await import('../utils/permissions');
    expect(ticketActions(t, new Set(PERMISSIONS.BUSINESS_USER), 7).edit).toBe(true);
    expect(ticketActions(t, new Set(PERMISSIONS.DEVELOPER), 7).edit).toBe(false);
    // Other actions are unchanged: the developer can still work the ticket.
    expect(ticketActions({ ...t, status: 'ASSIGNED' }, new Set(PERMISSIONS.DEVELOPER), 7).startWork).toBe(true);
    expect(ticketActions({ ...t, status: 'CLOSED' }, new Set(PERMISSIONS.BUSINESS_USER), 7).edit).toBe(false);
  });

  it('gives the admin roles no edit, even on a NEW ticket they raised earlier', async () => {
    const { ticketActions } = await import('../utils/permissions');
    const own = { status: 'NEW', type: 'INCIDENT', createdBy: { id: 7 } };
    expect(ticketActions(own, new Set(PERMISSIONS.PROJECT_ADMIN), 7).edit).toBe(false);
    // A creator who still holds the create permission may edit their own NEW ticket.
    expect(ticketActions(own, new Set(PERMISSIONS.BUSINESS_USER), 7).edit).toBe(true);
  });
});

describe('start of a session', () => {
  it('shows only Administration to an administrator until a project is chosen, even with a single project', async () => {
    fakeApi({
      ...sessionRoutes(me([[orgi, 'PROJECT_ADMIN']], GLOBAL), [orgi]),
      'GET /dashboard': () => ({ totalProjects: 1, activeProjects: 1, totalUsers: 1, totalTickets: 0, projects: [] }),
      'GET /notifications': () => page([]),
    });
    renderApp('/dashboard');
    await screen.findByRole('button', { name: /Administration/ });
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('');
    expect(screen.queryByRole('button', { name: /^Tickets/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Project Setup/ })).not.toBeInTheDocument();
  });
});

describe('delete user', () => {
  const superAdmin = me([], ['USER_MANAGE', 'PROJECT_MANAGE']);
  const target = { id: 21, username: 'pavithra', fullName: 'Pavithra', email: 'p@example.com', active: true, createdDate: '2026-12-08T10:00:00' };
  it('lists the related records when deletion is refused and offers to deactivate instead', async () => {
    const api = fakeApi({
      ...sessionRoutes(superAdmin, []),
      'GET /users': () => page([target]),
      'DELETE /users/21': () => new HttpError(409, 'User cannot be deleted because related records exist: tickets, worklogs'),
      'PATCH /users/21/status': () => ({ ...target, active: false }),
    });
    renderApp('/admin/users');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete pavithra' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete permanently' }));
    expect(await screen.findByText('User cannot be deleted')).toBeInTheDocument();
    expect(screen.getByText('Worklogs logged by this user')).toBeInTheDocument();
    expect(screen.getByText('Tickets created by, assigned to, resolved or reopened by this user')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Deactivate user' }));
    await waitFor(() => expect(api.find('PATCH', '/users/21/status')[0].body).toEqual({ active: false }));
  });
});

describe('create user', () => {
  it('uses the email as the username and does not ask for one', async () => {
    const admin = me([[orgi, 'PROJECT_ADMIN']], GLOBAL);
    const api = fakeApi({ ...sessionRoutes(admin, [orgi]), 'GET /roles': () => [], 'POST /users': () => ({ id: 50 }), 'GET /users': () => page([]) });
    renderApp('/admin/users/new');
    expect(await screen.findByRole('textbox', { name: /Email/ })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /Username/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Email/ }), 'kumar@gmail.com');
    await userEvent.type(screen.getByRole('textbox', { name: /Full name/ }), 'Kumar');
    await userEvent.type(screen.getByLabelText('Initial password'), 'kumar@123');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.find('POST', '/users')).toHaveLength(1));
    expect(api.find('POST', '/users')[0].body).toEqual({ email: 'kumar@gmail.com', fullName: 'Kumar', password: 'kumar@123' });
  });
});

describe('ticket list application columns', () => {
  it('shows the project, application type and application, and searches by them', async () => {
    const context = (applicationGroupName, applicationName) => ({ customerContext: { applicationGroupName, applicationName } });
    fakeApi({
      ...sessionRoutes(developer, [orgi]),
      'GET /projects/1/tickets': () => page([ticket({ id: 5, summary: 'Web down' }), ticket({ id: 6, ticketNumber: 'T2', summary: 'App down' })]),
      'GET /projects/1/tickets/5': () => ticket(context('Web Support', 'Portal')),
      'GET /projects/1/tickets/6': () => ticket({ id: 6, ...context('Mobile Support', 'Phone App') }),
    });
    renderApp('/projects/1/tickets');
    expect(await screen.findByRole('cell', { name: 'Web Support' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Phone App' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'ORGI Platform' })).toHaveLength(2);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'Mobile Support');
    await waitFor(() => expect(screen.queryByRole('cell', { name: 'Web down' })).not.toBeInTheDocument());
    expect(screen.getByRole('cell', { name: 'App down' })).toBeInTheDocument();
  });
});

describe('ticket list application filter', () => {
  it('narrows the ticket list, offering a developer only their support groups', async () => {
    const group = (id, groupName, applicationName, userId) => ({
      group: { id, groupName, status: 'ACTIVE' }, applications: [{ applicationName, status: 'ACTIVE' }], supportMembers: [{ userId, status: 'ACTIVE' }],
    });
    const context = (applicationGroupName, applicationName) => ({ customerContext: { applicationGroupName, applicationName } });
    fakeApi({
      ...sessionRoutes(developer, [orgi]),
      'GET /projects/1/customers': () => page([{ id: 3, customerName: 'ABC' }]),
      'GET /projects/1/customers/3': () => ({ customer: { id: 3 }, applicationGroups: [group(8, 'Web', 'Portal', 7), group(9, 'Mobile', 'Phone App', 7), group(10, 'Billing', 'Invoices', 99)] }),
      'GET /projects/1/tickets': () => page([ticket({ id: 5, summary: 'Web down' }), ticket({ id: 6, ticketNumber: 'T2', summary: 'App down' })]),
      'GET /projects/1/tickets/5': () => ticket(context('Web', 'Portal')),
      'GET /projects/1/tickets/6': () => ticket({ id: 6, ...context('Mobile', 'Phone App') }),
    });
    renderApp('/projects/1/tickets');
    await screen.findByRole('cell', { name: 'Web down' });
    const type = await screen.findByRole('combobox', { name: 'Application type' });
    expect(within(type).queryByRole('option', { name: 'Billing' })).not.toBeInTheDocument();
    await userEvent.selectOptions(type, 'Mobile');
    await waitFor(() => expect(screen.queryByRole('cell', { name: 'Web down' })).not.toBeInTheDocument());
    expect(await screen.findByRole('cell', { name: 'App down' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(await screen.findByRole('cell', { name: 'Web down' })).toBeInTheDocument();
  });
});
