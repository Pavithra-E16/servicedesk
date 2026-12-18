import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeApi, GLOBAL, HttpError, me, orgi, renderApp, sessionRoutes } from './fakeApi';

const admin = me([[orgi, 'PROJECT_ADMIN']], GLOBAL);

const roles = [
  { id: 1, code: 'SUPER_ADMIN', name: 'Super Admin', scope: 'GLOBAL', systemRole: true, permissions: [] },
  { id: 3, code: 'BUSINESS_USER', name: 'Business User', scope: 'PROJECT', systemRole: true, permissions: [] },
  { id: 4, code: 'DEVELOPER', name: 'Developer', scope: 'PROJECT', systemRole: true, permissions: [] },
];

const perm = (permissionCode, permissionName, action, assigned, selectable = true) =>
  ({ permissionCode, permissionName, description: null, action, scope: 'PROJECT', assigned, selectable });

/** A matrix in the shape the backend returns, with `held` codes assigned. */
function matrix(roleId, held, extra = {}) {
  const role = roles.find((r) => r.id === roleId);
  const editable = extra.editable ?? true;
  const p = (code, name, action) => perm(code, name, action, held.includes(code), editable);
  const module = (moduleCode, moduleName, permissions, advancedPermissions = []) =>
    ({ moduleCode, moduleName, moduleGroup: 'Group', selectionState: 'NONE', permissions, advancedPermissions });
  return {
    roleId, roleCode: role.code, roleName: role.name, roleScope: role.scope, editable, readOnlyReason: null,
    affectsAllProjects: role.scope === 'PROJECT', ...extra,
    modules: [
      module('CUSTOMERS', 'Customers', [p('CUSTOMER_CREATE', 'Add customers', 'ADD'), p('CUSTOMER_UPDATE', 'Edit customers', 'EDIT'), p('CUSTOMER_VIEW', 'View customers', 'VIEW')]),
      module('TICKETS', 'Tickets', [p('TICKET_UPDATE', 'Edit tickets', 'EDIT')], [p('TICKET_VIEW_OWN', 'View own tickets only', 'SPECIAL')]),
      module('USERS', 'Users', [], [p('USER_MANAGE', 'Manage users', 'SPECIAL')]),
      module('INCIDENTS', 'Incidents', [], [p('TICKET_CREATE_INCIDENT', 'Create incidents', 'SPECIAL')]),
    ],
  };
}

const HELD = { 1: ['CUSTOMER_VIEW'], 3: ['CUSTOMER_VIEW', 'LEGACY_CODE'], 4: ['TICKET_UPDATE'] };

const routes = (user = admin) => ({
  ...sessionRoutes(user, [orgi]),
  'GET /roles': () => roles,
  'GET /permissions/matrix': ({ params }) => matrix(params.roleId, HELD[params.roleId],
    params.roleId === 1 ? { editable: false, readOnlyReason: 'The SUPER_ADMIN role is protected and cannot be changed' } : {}),
  'GET /roles/1/permissions': () => HELD[1],
  'GET /roles/3/permissions': () => HELD[3],
  'GET /roles/4/permissions': () => HELD[4],
  'PUT /permissions/matrix': ({ body }) => matrix(body.roleId, body.permissionCodes),
});

const box = (name) => screen.getByRole('checkbox', { name });
const button = (name) => screen.getByRole('button', { name });
const choose = async (id) => userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Select Role' }), String(id));
async function open(overrides = {}, role = 3) {
  const api = fakeApi({ ...routes(), ...overrides });
  renderApp('/admin/permissions');
  await choose(role);
  await screen.findByRole('checkbox', { name: 'Select all Customers' });
  return api;
}

describe('permission matrix', () => {
  it('asks for a role, lists roles from the backend and shows what the role already has', async () => {
    const api = fakeApi(routes());
    renderApp('/admin/permissions');
    expect(await screen.findByText(/Select a role to see/)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'DEVELOPER' })).toBeInTheDocument();
    for (const name of ['#', 'Module Name', 'Add', 'Edit', 'Delete', 'View']) expect(screen.getByRole('columnheader', { name })).toBeInTheDocument();
    await choose(3);
    expect(await screen.findByRole('checkbox', { name: 'View Customers' })).toBeChecked();
    expect(box('Add Customers')).not.toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Delete Customers' })).not.toBeInTheDocument();
    expect(box('Select all Customers')).toBePartiallyChecked();
    expect(button('Save Permissions')).toBeDisabled();
    // Permissions are global: no project id is ever sent.
    expect(api.find('GET', '/permissions/matrix')[0].params).toEqual({ roleId: 3 });
  });

  it('selects and clears a whole module', async () => {
    await open();
    await userEvent.click(box('Select all Customers'));
    for (const name of ['Add Customers', 'Edit Customers', 'View Customers']) expect(box(name)).toBeChecked();
    expect(box('Select all Customers')).toBeChecked();
    expect(box('Select all Customers')).not.toBePartiallyChecked();
    await userEvent.click(box('Select all Customers'));
    for (const name of ['Add Customers', 'Edit Customers', 'View Customers']) expect(box(name)).not.toBeChecked();
    expect(box('Select all Customers')).not.toBePartiallyChecked();
  });

  it('does not send a permission the role cannot hold, so older data does not block the save', async () => {
    const withGlobal = ({ params }) => {
      const m = matrix(params.roleId, ['CUSTOMER_VIEW', 'USER_MANAGE']);
      // The role still holds a global permission from older data; the matrix shows it ticked but not selectable.
      m.modules.find((x) => x.moduleCode === 'USERS').advancedPermissions[0].selectable = false;
      return m;
    };
    const api = await open({ 'GET /permissions/matrix': withGlobal, 'GET /roles/3/permissions': () => ['CUSTOMER_VIEW', 'USER_MANAGE'] });
    await userEvent.click(box('Add Customers'));
    await userEvent.click(button('Save Permissions'));
    await waitFor(() => expect(api.find('PUT', '/permissions/matrix')).toHaveLength(1));
    expect(api.find('PUT', '/permissions/matrix')[0].body.permissionCodes.sort()).toEqual(['CUSTOMER_CREATE', 'CUSTOMER_VIEW']);
  });

  it('saves exactly the selected codes, keeping ones the matrix does not list', async () => {
    const api = await open();
    await userEvent.click(box('Add Customers'));
    await userEvent.click(box('Select all Tickets'));
    await userEvent.click(box('Select all Users'));
    expect(screen.queryByText(/advanced permissions/i)).not.toBeInTheDocument();
    await userEvent.click(button('Save Permissions'));
    await waitFor(() => expect(api.find('PUT', '/permissions/matrix')).toHaveLength(1));
    const { roleId, permissionCodes } = api.find('PUT', '/permissions/matrix')[0].body;
    expect(roleId).toBe(3);
    expect(permissionCodes.sort()).toEqual(['CUSTOMER_CREATE', 'CUSTOMER_VIEW', 'LEGACY_CODE', 'TICKET_UPDATE', 'USER_MANAGE']);
    expect(await screen.findByText('Permissions of Business User saved')).toBeInTheDocument();
    expect(button('Save Permissions')).toBeDisabled();
    expect(box('Add Customers')).toBeChecked();
  });

  it('sets a special permission on its own under More', async () => {
    const api = await open();
    expect(screen.queryByRole('checkbox', { name: 'View own tickets only' })).not.toBeInTheDocument();
    await userEvent.click(button('More permissions of Tickets'));
    await userEvent.click(box('View own tickets only'));
    expect(box('Edit Tickets')).not.toBeChecked();
    expect(button('More permissions of Tickets')).toHaveTextContent('1/1');
    await userEvent.click(button('Save Permissions'));
    await waitFor(() => expect(api.find('PUT', '/permissions/matrix')).toHaveLength(1));
    expect(api.find('PUT', '/permissions/matrix')[0].body.permissionCodes).toContain('TICKET_VIEW_OWN');
  });

  it('shows create permissions in the Add column', async () => {
    const api = await open();
    expect(screen.queryByRole('button', { name: 'More permissions of Incidents' })).not.toBeInTheDocument();
    await userEvent.click(box('Add Incidents'));
    await userEvent.click(button('Save Permissions'));
    await waitFor(() => expect(api.find('PUT', '/permissions/matrix')).toHaveLength(1));
    expect(api.find('PUT', '/permissions/matrix')[0].body.permissionCodes).toContain('TICKET_CREATE_INCIDENT');
  });

  it('shows the backend error and keeps the selection', async () => {
    await open({ 'PUT /permissions/matrix': () => new HttpError(400, 'A project role cannot hold global permissions') });
    await userEvent.click(box('Add Customers'));
    await userEvent.click(button('Save Permissions'));
    expect(await screen.findByRole('alert')).toHaveTextContent('A project role cannot hold global permissions');
    expect(box('Add Customers')).toBeChecked();
    expect(button('Save Permissions')).toBeEnabled();
  });

  it('cancel restores the saved permissions', async () => {
    const api = await open();
    await userEvent.click(box('View Customers'));
    await userEvent.click(button('Cancel'));
    expect(box('View Customers')).toBeChecked();
    expect(api.find('PUT', '/permissions/matrix')).toHaveLength(0);
  });

  it('confirms before discarding changes when the role is switched', async () => {
    await open();
    await userEvent.click(box('Add Customers'));
    await choose(4);
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(box('Edit Tickets')).toBeChecked());
    expect(box('Add Customers')).not.toBeChecked();
    expect(box('View Customers')).not.toBeChecked();
  });

  it('shows a protected role read-only', async () => {
    await open({}, 1);
    expect(screen.getByText(/SUPER_ADMIN role is protected/)).toBeInTheDocument();
    expect(box('View Customers')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save Permissions' })).not.toBeInTheDocument();
  });

  it('is closed to users without ROLE_MANAGE', async () => {
    fakeApi(routes(me([[orgi, 'PROJECT_ADMIN']])));
    renderApp('/admin/permissions');
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
  });

  it('opens from the role list with that role selected', async () => {
    fakeApi(routes());
    renderApp('/admin/roles');
    await userEvent.click(await screen.findByRole('button', { name: 'Permissions of Developer' }));
    expect(await screen.findByRole('checkbox', { name: 'Edit Tickets' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Select Role' })).toHaveValue('4');
  });
});
