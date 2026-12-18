import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, HttpError, me, orgi, page, renderApp, sessionRoutes, ticket } from './fakeApi';

const admin = me([[orgi, 'PROJECT_ADMIN']]);
const developer = me([[orgi, 'DEVELOPER']]);
const business = me([[orgi, 'BUSINESS_USER']]);

const customer = { id: 3, projectId: 1, customerName: 'ABC Company', customerCode: 'ABC', description: null, contactEmail: null, contactPhone: null, address: null, status: 'ACTIVE', createdDate: '2026-12-01T00:00:00Z', userId: 30, username: 'john', fullName: 'John', groupCount: 1, applicationCount: 1 };
const xyz = { ...customer, id: 4, customerName: 'XYZ Company', customerCode: 'XYZ', userId: 31, username: 'xyz', fullName: 'XYZ Company', groupCount: 0, applicationCount: 0 };
const john = { id: 21, customerId: 3, userId: 30, fullName: 'John', email: 'john@x.io', primary: true, status: 'ACTIVE' };
const group = { id: 8, groupName: 'Web Support', groupCode: 'WEB', status: 'ACTIVE', applicationCount: 1, customerCount: 1, supportMemberCount: 1 };
const mobile = { ...group, id: 9, groupName: 'Mobile Support', groupCode: 'MOB', customerCount: 0 };
const portal = { associationId: 50, groupId: 8, applicationId: 60, applicationName: 'Customer Portal', applicationCode: 'PORTAL', applicationStatus: 'ACTIVE', status: 'ACTIVE' };
const ravi = { id: 70, groupId: 8, userId: 40, fullName: 'Ravi', email: 'ravi@x.io', supportRole: 'SUPPORT_MEMBER', status: 'ACTIVE', addedDate: '2026-12-01T00:00:00Z' };
const groupDetail = { group, applications: [portal], supportMembers: [ravi] };
const detail = (c, extra = {}) => ({ customer: c, users: [], applicationGroups: [], counts: { activeUsers: 0, applicationGroups: 0 }, ...extra });

const customerRoutes = {
  'GET /projects/1/customers': () => page([customer, xyz]),
  'GET /projects/1/customers/3': () => detail(customer, { users: [john], applicationGroups: [groupDetail], counts: { activeUsers: 1, applicationGroups: 1 } }),
  'GET /projects/1/customers/4': () => detail(xyz),
  'GET /projects/1/customers/3/users': () => [john],
  'GET /projects/1/application-groups/8': () => groupDetail,
  'GET /projects/1/application-groups': () => page([group, mobile]),
  'GET /projects/1/application-groups/8/applications': () => [portal],
  'GET /projects/1/application-groups/9/applications': () => [],
};

describe('customer management', () => {
  it('lists the project business users with their counts and searches on the server', async () => {
    const api = fakeApi({ ...sessionRoutes(admin, [orgi]), ...customerRoutes });
    renderApp('/projects/1/customers');
    const row = (await screen.findByRole('cell', { name: 'ABC Company' })).closest('tr');
    expect(within(row).getByRole('cell', { name: 'john' })).toBeInTheDocument();
    expect(within(row).getAllByRole('cell', { name: '1' })).toHaveLength(2);
    // Customers are the business users: nothing to create, no per-row detail calls.
    expect(screen.queryByRole('button', { name: 'Create Customer' })).not.toBeInTheDocument();
    expect(api.find('GET', '/projects/1/customers/3')).toHaveLength(0);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'xy');
    await waitFor(() => expect(api.find('GET', '/projects/1/customers').at(-1).params).toMatchObject({ q: 'xy', sort: 'customerName,asc' }));
  });

  it('edits only the contact details of a customer', async () => {
    const api = fakeApi({ ...sessionRoutes(admin, [orgi]), ...customerRoutes, 'PUT /projects/1/customers/3': () => customer });
    renderApp('/projects/1/customers');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit ABC Company' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('textbox', { name: /Customer name/ })).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Contact phone/ }), '12345');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.find('PUT', '/projects/1/customers/3')).toHaveLength(1));
    expect(api.find('PUT', '/projects/1/customers/3')[0].body).toEqual({ contactPhone: '12345' });
  });

  it('shows the business user and the application groups, with no way to add customer users', async () => {
    fakeApi({ ...sessionRoutes(admin, [orgi]), ...customerRoutes });
    renderApp('/projects/1/customers/3');
    expect(await screen.findByRole('cell', { name: 'Web Support' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Customer Users' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Customer User' })).not.toBeInTheDocument();
  });

  it('removes a support member from this group only', async () => {
    const api = fakeApi({ ...sessionRoutes(admin, [orgi]), ...customerRoutes, 'DELETE /projects/1/application-groups/8/support-members/70': () => '' });
    renderApp('/projects/1/application-groups/8');
    await userEvent.click(await screen.findByRole('tab', { name: 'Support Team' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Ravi' }));
    expect(screen.getByText(/from Web Support only/)).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.find('DELETE', '/projects/1/application-groups/8/support-members/70')).toHaveLength(1));
  });

  it('adds several support members with their roles', async () => {
    const api = fakeApi({
      ...sessionRoutes(admin, [orgi]), ...customerRoutes,
      'GET /projects/1/users/search': () => page([{ id: 41, fullName: 'Alex', email: 'alex@x.io' }, { id: 42, fullName: 'Peter', email: 'peter@x.io' }]),
      'POST /projects/1/application-groups/8/support-members': () => [],
    });
    renderApp('/projects/1/application-groups/8');
    await userEvent.click(await screen.findByRole('tab', { name: 'Support Team' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add Support Member' }));
    const dialog = screen.getByRole('dialog');
    for (const name of [/Alex/, /Peter/]) {
      await userEvent.click(within(dialog).getByRole('combobox', { name: 'Internal users' }));
      await userEvent.click(await screen.findByRole('option', { name }));
    }
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Role of Alex' }), 'SUPPORT_LEAD');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/application-groups/8/support-members')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/application-groups/8/support-members')[0].body.members).toEqual([
      { userId: 41, supportRole: 'SUPPORT_LEAD' }, { userId: 42, supportRole: 'SUPPORT_MEMBER' },
    ]);
  });
});

describe('project-level application groups', () => {
  it('lists the project groups with their business user counts and creates one without a customer', async () => {
    const api = fakeApi({ ...sessionRoutes(admin, [orgi]), ...customerRoutes, 'POST /projects/1/application-groups': () => group });
    renderApp('/projects/1/application-groups');
    const row = (await screen.findByRole('cell', { name: 'Mobile Support' })).closest('tr');
    expect(within(row).getByRole('cell', { name: 'MOB' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create Application Group' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByRole('textbox', { name: /Customer$/ })).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Application group name/ }), 'Web Support');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Group code/ }), 'WEB');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/application-groups')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/application-groups')[0].body).toEqual({ groupName: 'Web Support', groupCode: 'WEB' });
  });

  it('manages the group applications and support team inside the customer page', async () => {
    const api = fakeApi({
      ...sessionRoutes(admin, [orgi]), ...customerRoutes,
      'GET /projects/1/applications': () => page([{ id: 60, applicationName: 'Customer Portal', applicationCode: 'PORTAL', status: 'ACTIVE' }, { id: 61, applicationName: 'Billing', applicationCode: 'BILL', status: 'ACTIVE' }]),
      'POST /projects/1/application-groups/8/applications': () => [],
      'DELETE /projects/1/application-groups/8/support-members/70': () => '',
    });
    renderApp('/projects/1/customers/3');
    await userEvent.click(await screen.findByRole('tab', { name: 'Applications' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add Application' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Applications' }));
    await userEvent.click(await screen.findByRole('option', { name: /Billing/ }));
    // Customer Portal is already in a group, so it is not offered.
    expect(screen.queryByRole('option', { name: /Customer Portal/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/application-groups/8/applications')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/application-groups/8/applications')[0].body).toEqual({ applicationIds: [61] });
    await userEvent.click(await screen.findByRole('tab', { name: 'Support Team' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Ravi from Web Support' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.find('DELETE', '/projects/1/application-groups/8/support-members/70')).toHaveLength(1));
  });

  it('assigns existing groups to a business user and unassigns one', async () => {
    const api = fakeApi({
      ...sessionRoutes(admin, [orgi]), ...customerRoutes,
      'POST /projects/1/customers/3/application-groups': () => [],
      'DELETE /projects/1/customers/3/application-groups/8': () => '',
    });
    renderApp('/projects/1/customers/3');
    await userEvent.click(await screen.findByRole('button', { name: 'Assign Application Groups' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Application groups' }));
    await userEvent.click(await screen.findByRole('option', { name: /Mobile Support/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/customers/3/application-groups')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/customers/3/application-groups')[0].body).toEqual({ groupIds: [9] });
    await userEvent.click(await screen.findByRole('button', { name: 'Unassign Web Support' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Unassign' }));
    await waitFor(() => expect(api.find('DELETE', '/projects/1/customers/3/application-groups/8')).toHaveLength(1));
  });
});

describe('phase 2 permissions', () => {
  it('gives a developer a read-only view', async () => {
    fakeApi({ ...sessionRoutes(developer, [orgi]), ...customerRoutes });
    renderApp('/projects/1/customers');
    await screen.findByRole('cell', { name: 'ABC Company' });
    expect(screen.queryByRole('button', { name: 'Create Customer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit ABC Company' })).not.toBeInTheDocument();
  });

  it('blocks a business user from the support assignments page', async () => {
    fakeApi(sessionRoutes(business, [orgi]));
    renderApp('/projects/1/support-assignments');
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });
});

describe('ticket customer fields', () => {
  it('loads dependent options, clears them when the customer changes and sends the ids', async () => {
    const api = fakeApi({
      ...sessionRoutes(me([[orgi, 'TICKET_STAFF']]), [orgi]), ...customerRoutes,
      'POST /projects/1/incidents': () => ticket(),
    });
    renderApp('/projects/1/incidents/new');
    const customerSelect = await screen.findByRole('combobox', { name: 'Customer' });
    const groupSelect = () => screen.getByRole('combobox', { name: 'Application Type' });
    const applicationSelect = () => screen.getByRole('combobox', { name: 'Application' });
    await userEvent.selectOptions(customerSelect, '3');
    await screen.findByRole('option', { name: 'Web Support' });
    await userEvent.selectOptions(groupSelect(), '8');
    await userEvent.selectOptions(applicationSelect(), '60');
    await userEvent.selectOptions(customerSelect, '4');
    expect(groupSelect()).toHaveValue('');
    expect(applicationSelect()).toHaveValue('');
    expect(screen.queryByRole('option', { name: 'Web Support' })).not.toBeInTheDocument();

    await userEvent.selectOptions(customerSelect, '3');
    await screen.findByRole('option', { name: 'Web Support' });
    await userEvent.selectOptions(groupSelect(), '8');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Customer user' }), '21');
    await userEvent.type(screen.getByRole('textbox', { name: /Summary/ }), 'Login fails');
    await userEvent.type(screen.getByRole('textbox', { name: /Detailed description/ }), 'HTTP 500');
    await userEvent.type(screen.getByRole('spinbutton', { name: /users impacted/ }), '3');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Priority/ }), 'P1');
    await userEvent.click(screen.getByRole('button', { name: 'Create incident' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/incidents')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/incidents')[0].body.customerContext).toEqual({ customerId: 3, applicationGroupId: 8, customerUserId: 21 });
  });
});

describe('application dropdown follows the selected group', () => {
  it('lists only the applications of the chosen group and clears the choice when the group changes', async () => {
    fakeApi({
      ...sessionRoutes(business, [orgi]),
      'GET /projects/1/ticket-form/application-options': () => [
        { groupId: 8, groupName: 'Web Support', customerId: 3, customerName: 'ABC', customerUserId: 33, applications: [{ applicationId: 60, applicationName: 'WebApplication' }] },
        { groupId: 9, groupName: 'Mobile App support', customerId: 3, customerName: 'ABC', customerUserId: 33, applications: [{ applicationId: 61, applicationName: 'Mobile App' }] },
        { groupId: 10, groupName: 'Empty group', customerId: 3, customerName: 'ABC', customerUserId: 33, applications: [] },
      ],
    });
    renderApp('/projects/1/incidents/new');
    await screen.findByRole('option', { name: 'Web Support' });
    const type = screen.getByRole('combobox', { name: 'Application Type' });
    const application = () => screen.getByRole('combobox', { name: 'Application' });
    const names = () => within(application()).getAllByRole('option').map((o) => o.textContent).filter((n) => n !== 'Select application');
    expect(application()).toBeDisabled();
    await userEvent.selectOptions(type, '9');
    expect(names()).toEqual(['Mobile App']);
    await userEvent.selectOptions(application(), '61');
    await userEvent.selectOptions(type, '8');
    expect(names()).toEqual(['WebApplication']);
    expect(application()).toHaveValue('');
    await userEvent.selectOptions(type, '10');
    expect(application()).toBeDisabled();
    expect(screen.getByText(/has no applications yet/)).toBeInTheDocument();
  });
});

describe('business user ticket form', () => {
  it('asks only for application group and application and sends the matching ids', async () => {
    const api = fakeApi({
      ...sessionRoutes(business, [orgi]),
      'GET /projects/1/ticket-form/application-options': () => [{
        groupId: 8, groupName: 'Web Support', customerId: 3, customerName: 'ABC Company', customerUserId: 33,
        applications: [{ applicationId: 60, applicationName: 'Customer Portal' }],
      }],
      'POST /projects/1/incidents': () => ticket(),
    });
    renderApp('/projects/1/incidents/new');
    await screen.findByRole('option', { name: 'Web Support' });
    // Only the top bar project switcher; the form has no project field.
    expect(screen.getAllByRole('combobox', { name: 'Project' })).toHaveLength(1);
    for (const name of ['Customer', 'Customer user']) expect(screen.queryByRole('combobox', { name })).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Application Type' }), '8');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Application' }), '60');
    await userEvent.type(screen.getByRole('textbox', { name: /Summary/ }), 'Login fails');
    await userEvent.type(screen.getByRole('textbox', { name: /Detailed description/ }), 'HTTP 500');
    await userEvent.type(screen.getByRole('spinbutton', { name: /users impacted/ }), '3');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Priority/ }), 'P1');
    await userEvent.click(screen.getByRole('button', { name: 'Create incident' }));
    await waitFor(() => expect(api.find('POST', '/projects/1/incidents')).toHaveLength(1));
    expect(api.find('POST', '/projects/1/incidents')[0].body.customerContext).toEqual({ customerId: 3, customerUserId: 33, applicationGroupId: 8, applicationId: 60 });
  });
});
