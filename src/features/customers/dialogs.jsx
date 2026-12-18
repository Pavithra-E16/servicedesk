import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Combobox } from '../../components/Combobox';
import { FormText } from '../../components/FormFields';
import { FormDialog, submitForm } from '../../components/Modal';
import { Alert } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { applicationApi, customerApi, groupApi } from '../../services/customerService';
import { applicationSchema, customerSchema, groupSchema } from '../../validation/schemas';

const blankToUndefined = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v === '' ? undefined : v]));
const pick = (schema, record) => Object.fromEntries(Object.keys(schema.shape).map((k) => [k, record?.[k] ?? '']));

export function CustomerDialog({ projectId, customer, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(customerSchema), defaultValues: pick(customerSchema, customer) });
  return (
    <FormDialog wide title={`Edit ${customer.customerName}`} onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => {
        await customerApi.update(projectId, customer.id, blankToUndefined(v));
        toast.success('Customer saved');
        onDone();
      })}>
      <p className="muted small">The name and email follow the business user. Change them in User Management.</p>
      <div className="form-grid">
        <FormText control={control} name="contactPhone" label="Contact phone" />
        <FormText control={control} name="description" label="Description" multiline />
        <FormText control={control} name="address" label="Address" multiline />
      </div>
    </FormDialog>
  );
}

export function ApplicationDialog({ projectId, application, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(applicationSchema), defaultValues: pick(applicationSchema, application) });
  return (
    <FormDialog title={application ? `Edit ${application.applicationName}` : 'Create application'} onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => {
        const { applicationCode, ...body } = blankToUndefined(v);
        if (application) await applicationApi.update(projectId, application.id, body);
        else await applicationApi.create(projectId, { ...body, applicationCode });
        toast.success('Application saved');
        onDone();
      })}>
      <FormText control={control} name="applicationName" label="Application name" required />
      <FormText control={control} name="applicationCode" label="Application code" required disabled={!!application} />
      <FormText control={control} name="description" label="Description" multiline />
    </FormDialog>
  );
}

/** Business users (customers) that can still be picked. */
function CustomerPicker({ projectId, label, value, onChange, exclude = new Set() }) {
  const [q, setQ] = useState('');
  const found = useAsync(
    () => customerApi.search(projectId, { q: q || undefined, status: 'ACTIVE', size: 20 }).then((r) => r.content),
    [projectId, q]);
  return (
    <>
      {found.error && <Alert type="error">{found.error}</Alert>}
      <Combobox multiple label={label} loading={found.loading} value={value} onChange={onChange} onSearch={setQ}
        options={(found.data ?? []).filter((c) => !exclude.has(c.id))}
        getLabel={(c) => `${c.customerName}${c.username ? ` (${c.username})` : ''}`} getKey={(c) => c.id} emptyText="No business users" />
    </>
  );
}

/** Application groups belong to the project. A new group can be assigned to business users straight away. */
export function GroupDialog({ projectId, group, canAssign, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(groupSchema), defaultValues: pick(groupSchema, group) });
  const [users, setUsers] = useState([]);
  return (
    <FormDialog title={group ? `Edit ${group.groupName}` : 'Create application group'} onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => {
        const body = blankToUndefined(v);
        if (group) await groupApi.update(projectId, group.id, body);
        else await groupApi.create(projectId, { ...body, ...(users.length ? { customerIds: users.map((u) => u.id) } : {}) });
        toast.success('Application group saved');
        onDone();
      })}>
      <FormText control={control} name="groupName" label="Application group name" required />
      <FormText control={control} name="groupCode" label="Group code" required />
      <FormText control={control} name="description" label="Description" multiline />
      {!group && canAssign && <CustomerPicker projectId={projectId} label="Assign to business users (optional)" value={users} onChange={setUsers} />}
      {!group && <p className="muted small">Add the applications and the support team after creating the group. You can assign more users later.</p>}
    </FormDialog>
  );
}

/** Customer side: assign existing project groups to this business user. */
export function AssignGroupsDialog({ projectId, customerId, existing, onClose, onDone }) {
  const [selected, setSelected] = useState([]);
  const [q, setQ] = useState('');

  const found = useAsync(
    () => groupApi.search(projectId, { q: q || undefined, status: 'ACTIVE', size: 20 }).then((r) => r.content),
    [projectId, q]);
  return (
    <FormDialog title="Assign application groups" submitLabel="Assign" onClose={onClose} onSubmit={async () => {
      if (selected.length === 0) throw new Error('Choose at least one application group');
      await customerApi.assignGroups(projectId, customerId, selected.map((g) => g.id));
      toast.success('Application groups assigned');
      onDone();
    }}>
      {found.error && <Alert type="error">{found.error}</Alert>}
      <Combobox multiple label="Application groups" loading={found.loading} value={selected} onChange={setSelected} onSearch={setQ}
        options={(found.data ?? []).filter((g) => !existing.has(g.id))}
        getLabel={(g) => `${g.groupName} (${g.groupCode})`} getKey={(g) => g.id} emptyText="No application groups. Create one first." />
    </FormDialog>
  );
}
