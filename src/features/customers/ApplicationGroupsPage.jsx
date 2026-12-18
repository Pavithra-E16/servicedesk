import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton } from '../../components/Button';
import { CodeChip } from '../../components/Badges';
import { ServerTable } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { useProject } from '../../hooks/useProject';
import { groupApi } from '../../services/customerService';
import { customerSection } from '../../utils/permissions';
import { StatusDialog, StatusFilter, statusColumn } from './common';
import { GroupDialog } from './dialogs';

/** Project-level application groups. Create a group once, then assign it to as many business users as needed. */
export function ApplicationGroupsPage() {
  const { projectId, project, can } = useProject();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const changed = () => setVersion((v) => v + 1);
  const open = (row) => navigate(`/projects/${projectId}/application-groups/${row.id}`);
  const load = (page) => groupApi.search(projectId, { ...page, q: q || undefined, status: status || undefined });
  return (
    <>
      <PageHeader title="Application Groups" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: customerSection(can) }, { label: 'Application Groups' }]} />
      <ServerTable queryKey={`${projectId}:${q}:${status}:${version}`} load={load} onRowClick={open} exportName={`${project.code} Application Groups`}
        search={{ value: q, onChange: setQ }} searchPlaceholder="Search by group name or code…" emptyMessage="No application groups"
        filters={<StatusFilter value={status} onChange={setStatus} />}
        actions={can('APPLICATION_GROUP_CREATE') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'create' })}>Create Application Group</Button>}
        initialSort={{ field: 'groupName', sort: 'asc' }}
        columns={[
          { field: 'groupName', headerName: 'Application group', minWidth: 190, sortable: true },
          { field: 'groupCode', headerName: 'Group code', width: 130, sortable: true, renderCell: ({ row }) => <CodeChip value={row.groupCode} /> },
          { field: 'customerCount', headerName: 'Business users', width: 130 },
          { field: 'applicationCount', headerName: 'Applications', width: 120 },
          { field: 'supportMemberCount', headerName: 'Support team', width: 120, valueGetter: (_, r) => r.supportMemberCount ?? '—' },
          statusColumn,
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`Manage ${row.groupName}`} symbol={<SidebarIcon name="eye" size={16} />} onClick={() => open(row)} />
              {can('APPLICATION_GROUP_UPDATE') && <IconButton label={`Edit ${row.groupName}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'edit', row })} />}
              {can('APPLICATION_GROUP_UPDATE') && <IconButton label={`${row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${row.groupName}`} symbol={<SidebarIcon name="power" size={16} />} className={row.status === 'ACTIVE' ? 'is-success' : 'is-danger'} onClick={() => setDialog({ kind: 'status', row })} />}
            </>) },
        ]} />
      {dialog?.kind === 'create' && <GroupDialog projectId={projectId} canAssign={can('APPLICATION_GROUP_CUSTOMER_MANAGE') && can('CUSTOMER_VIEW')} onClose={close} onDone={changed} />}
      {dialog?.kind === 'edit' && <GroupDialog projectId={projectId} group={dialog.row} onClose={close} onDone={changed} />}
      {dialog?.kind === 'status' && (
        <StatusDialog name={dialog.row.groupName} status={dialog.row.status} onClose={close} onDone={changed}
          apply={(next) => groupApi.setStatus(projectId, dialog.row.id, next)} />
      )}
    </>
  );
}
