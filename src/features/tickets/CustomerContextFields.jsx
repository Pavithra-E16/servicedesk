import { TextField } from '../../components/FormFields';
import { Alert } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { customerApi } from '../../services/customerService';
import { ticketApi } from '../../services/ticketService';
import { STAFF_TICKET_VIEW } from '../../utils/permissions';

export const NO_CONTEXT = { customerId: '', customerUserId: '', applicationGroupId: '', applicationId: '' };

export const contextOf = (view) =>
  Object.fromEntries(Object.keys(NO_CONTEXT).map((k) => [k, view?.[k] ? String(view[k]) : '']));

/** The request body part: only the chosen ids, as numbers. {} means "no classification". */
export const contextBody = (value) =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v).map(([k, v]) => [k, Number(v)]));

const activeGroups = (detail) => (detail?.applicationGroups ?? []).filter((g) => g.group.status === 'ACTIVE');
const activeApplications = (group) => (group?.applications ?? []).filter((a) => a.status === 'ACTIVE' && a.applicationStatus === 'ACTIVE');

/**
 * What a business user sees: Application group and Application. The customer and customer user the
 * backend expects are filled in from the chosen group and the signed-in user.
 */
function GroupAndApplication({ projectId, value, onChange }) {
  // The backend returns only the groups this user may use, with the customer and own customer user resolved.
  const state = useAsync(async () => (await ticketApi.formOptions(projectId)).map((g) => {
    const id = String(g.groupId);
    return {
      id, name: g.groupName, customerName: g.customerName, applications: g.applications,
      context: { customerId: String(g.customerId), customerUserId: g.customerUserId ? String(g.customerUserId) : '', applicationGroupId: id, applicationId: '' },
    };
  }), [projectId]);
  const groups = state.data ?? [];
  const repeated = (name) => groups.filter((g) => g.name === name).length > 1;
  const applications = groups.find((g) => g.id === value.applicationGroupId)?.applications ?? [];
  return (
    <>
      <TextField label="Application Type" value={value.applicationGroupId} placeholderOption="Select application type" disabled={groups.length === 0}
        hint={state.data && groups.length === 0 ? 'No application type is linked to you. Ask your administrator.' : undefined}
        options={groups.map((g) => ({ value: g.id, label: repeated(g.name) ? `${g.name} (${g.customerName})` : g.name }))}
        onChange={(e) => onChange(groups.find((g) => g.id === e.target.value)?.context ?? NO_CONTEXT)} />
      <TextField label="Application" value={value.applicationId} placeholderOption="Select application" disabled={applications.length === 0}
        hint={value.applicationGroupId && applications.length === 0 ? 'This application type has no applications yet. Ask your administrator.' : undefined}
        options={applications.map((a) => ({ value: String(a.applicationId), label: a.applicationName }))}
        onChange={(e) => onChange({ ...value, applicationId: e.target.value })} />
      {state.error && <Alert type="warning">Applications could not be loaded: {state.error}</Alert>}
    </>
  );
}

/**
 * Staff who may view customers get every field. Everyone else gets Application Type and Application, so the
 * form never drops them for lack of a permission; if the options cannot be loaded a warning is shown instead.
 */
export function CustomerContextFields(props) {
  const { can } = usePermissions();
  return STAFF_TICKET_VIEW.some(can) && can('CUSTOMER_VIEW') ? <AllFields {...props} /> : <GroupAndApplication {...props} />;
}

/**
 * Customer, customer user, application group and application of a ticket. Every option comes from the
 * selected parent, and changing a parent clears what depends on it.
 */
function AllFields({ projectId, value, onChange }) {
  const customers = useAsync(
    () => customerApi.search(projectId, { status: 'ACTIVE', size: 100, sort: 'customerName,asc' }).then((r) => r.content),
    [projectId]);
  const detail = useAsync(
    () => (value.customerId ? customerApi.get(projectId, Number(value.customerId)) : Promise.resolve(null)),
    [projectId, value.customerId]);
  // While another customer's detail is loading, the previous one must not offer options.
  const current = String(detail.data?.customer.id ?? '') === value.customerId ? detail.data : null;

  const users = (current?.users ?? []).filter((u) => u.status === 'ACTIVE');
  const groups = activeGroups(current);
  const applications = activeApplications(groups.find((g) => String(g.group.id) === value.applicationGroupId));

  const select = (name, title, options, patch = {}, hint) => (
    <TextField label={title} value={value[name]} placeholderOption="None" options={options} hint={hint}
      disabled={name !== 'customerId' && options.length === 0}
      onChange={(e) => onChange({ ...value, ...patch, [name]: e.target.value })} />
  );

  if (customers.error) return <Alert type="warning">Customers could not be loaded: {customers.error}</Alert>;
  if (!customers.data?.length && !value.customerId) return null;
  return (
    <>
      {detail.error && <Alert type="error">{detail.error}</Alert>}
      {select('customerId', 'Customer', (customers.data ?? []).map((c) => ({ value: String(c.id), label: c.customerName })),
        { customerUserId: '', applicationGroupId: '', applicationId: '' })}
      {select('customerUserId', 'Customer user', users.map((u) => ({ value: String(u.id), label: u.fullName })))}
      {select('applicationGroupId', 'Application Type', groups.map((g) => ({ value: String(g.group.id), label: g.group.groupName })),
        { applicationId: '' })}
      {select('applicationId', 'Application', applications.map((a) => ({ value: String(a.applicationId), label: a.applicationName })), {},
        value.applicationGroupId && applications.length === 0 ? 'This application group has no active applications.' : undefined)}
    </>
  );
}
