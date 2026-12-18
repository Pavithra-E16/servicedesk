import { useState } from 'react';
import { ActiveBadge } from '../../components/Badges';
import { Combobox } from '../../components/Combobox';
import { DataTable, loadAll } from '../../components/DataTable';
import { TextField } from '../../components/FormFields';
import { ConfirmDialog } from '../../components/Modal';
import { Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { auditApi } from '../../services/auditService';
import { customerApi } from '../../services/customerService';
import { userApi } from '../../services/userService';
import { formatDateTime, label } from '../../utils/format';

export const statusColumn = {
  field: 'status', headerName: 'Status', width: 110, sortable: true,
  valueGetter: (_, r) => (r.status === 'ACTIVE' ? 'Active' : 'Inactive'),
  renderCell: ({ row }) => <ActiveBadge active={row.status === 'ACTIVE'} />,
};

export const StatusFilter = ({ value, onChange }) => (
  <TextField label="Status" value={value} placeholderOption="All" onChange={(e) => onChange(e.target.value)}
    options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }]} />
);

/** Confirms an activate or deactivate and runs `apply(newStatus)`. */
export function StatusDialog({ name, status, apply, onClose, onDone }) {
  const next = status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const verb = next === 'ACTIVE' ? 'Activate' : 'Deactivate';
  return (
    <ConfirmDialog title={`${verb} ${name}`} confirmLabel={verb} message={`${verb} ${name}? History is kept.`}
      onClose={onClose} onConfirm={async () => {
        await apply(next);
        toast.success(`${name} was ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`);
        onDone();
      }} />
  );
}

/** Multi-select of existing users the backend says are eligible for the purpose. */
export function UserSearch({ projectId, purpose, label: title, value, onChange, exclude }) {
  const [q, setQ] = useState('');
  const users = useAsync(
    () => customerApi.searchUsers(projectId, { purpose, q: q || undefined, size: 20 }).then((r) => r.content),
    [projectId, purpose, q]);
  return (
    <>
      {users.error && <p className="muted small" role="alert">{users.error}</p>}
      <Combobox multiple label={title} loading={users.loading} value={value} onChange={onChange} onSearch={setQ}
        options={(users.data ?? []).filter((u) => !exclude.has(u.id))}
        getLabel={(u) => `${u.fullName} (${u.email})`} getKey={(u) => u.id} emptyText="No eligible users" />
    </>
  );
}

/**
 * Audit entries for a set of records. The audit API (AUDIT_VIEW) cannot filter, so entries are
 * matched here by project, entity type and id.
 */
export function History({ projectId, records }) {
  const { can } = usePermissions();
  const key = JSON.stringify(Object.entries(records).map(([type, ids]) => [type, [...ids]]));
  const state = useAsync(async () => {
    const all = await loadAll((page) => auditApi.list(page), 'id,desc');
    const names = can('USER_MANAGE')
      ? new Map((await loadAll((page) => userApi.search(page))).map((u) => [u.id, u.fullName]))
      : new Map();
    return all
      .filter((a) => a.projectId === projectId && records[a.entityType]?.has(a.entityId))
      .map((a) => ({ ...a, actor: names.get(a.actorId) ?? `User #${a.actorId}` }));
  }, [projectId, key]);
  return (
    <Loadable state={state}>{(rows) => (
      <DataTable rows={rows} emptyMessage="No history yet" columns={[
        { field: 'action', headerName: 'Action', width: 240, valueFormatter: (v) => label(v) },
        { field: 'actor', headerName: 'Changed by', width: 180 },
        { field: 'createdDate', headerName: 'Date and time', width: 180, valueFormatter: (v) => formatDateTime(v) },
        { field: 'details', headerName: 'Description', minWidth: 240 },
      ]} />
    )}</Loadable>
  );
}
