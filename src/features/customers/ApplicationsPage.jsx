import { customerSection } from '../../utils/permissions';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActiveBadge, CodeChip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { ServerTable } from '../../components/DataTable';
import { Fields } from '../../components/Fields';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Loadable } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { applicationApi } from '../../services/customerService';
import { StatusDialog, StatusFilter, statusColumn } from './common';
import { ApplicationDialog } from './dialogs';

const activeGroups = (detail) => detail.groups.filter((g) => g.status === 'ACTIVE');

function ViewDialog({ projectId, id, onClose }) {
  const state = useAsync(() => applicationApi.get(projectId, id), [projectId, id]);
  return (
    <Modal title="Application" onClose={onClose}>
      <Loadable state={state}>{(d) => (
        <div className="stack">
          <Fields items={[['Name', d.application.applicationName], ['Code', d.application.applicationCode], ['Status', <ActiveBadge active={d.application.status === 'ACTIVE'} />], ['Description', d.application.description || '—']]} />
          <h3 className="card-title">Used by</h3>
          {activeGroups(d).length === 0 && <p className="muted">No application groups</p>}
          {activeGroups(d).map((g) => (
            <Link key={g.associationId} to={`/projects/${projectId}/application-groups/${g.groupId}`}>{g.groupName}</Link>
          ))}
        </div>
      )}</Loadable>
    </Modal>
  );
}

export function ApplicationsPage() {
  const { projectId, project, can } = useProject();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const reload = () => setVersion((v) => v + 1);

  // The list response has no group count, so it is read from each application's detail.
  const load = async (page) => {
    const result = await applicationApi.search(projectId, { ...page, q: q || undefined, status: status || undefined });
    const content = await Promise.all(result.content.map(async (a) => ({
      ...a, groupCount: await applicationApi.get(projectId, a.id).then((d) => activeGroups(d).length).catch(() => null),
    })));
    return { ...result, content };
  };

  return (
    <>
      <PageHeader title="Applications" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, ...(customerSection(can) === 'Applications' ? [] : [{ label: customerSection(can) }]), { label: 'Applications' }]} />
      <ServerTable queryKey={`${projectId}:${q}:${status}:${version}`} load={load} exportName={`${project.code} Applications`}
        search={{ value: q, onChange: setQ }} searchPlaceholder="Search by application name or code…" emptyMessage="No applications"
        filters={<StatusFilter value={status} onChange={setStatus} />}
        initialSort={{ field: 'applicationName', sort: 'asc' }}
        actions={can('APPLICATION_CREATE') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'create' })}>Create Application</Button>}
        columns={[
          { field: 'applicationName', headerName: 'Application name', minWidth: 180, sortable: true },
          { field: 'applicationCode', headerName: 'Application code', width: 160, sortable: true, renderCell: ({ row }) => <CodeChip value={row.applicationCode} /> },
          { field: 'description', headerName: 'Description', minWidth: 200 },
          { field: 'groupCount', headerName: 'Group associations', width: 160, valueGetter: (_, r) => r.groupCount ?? '—' },
          statusColumn,
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`View ${row.applicationName}`} symbol={<SidebarIcon name="eye" size={16} />} onClick={() => setDialog({ kind: 'view', row })} />
              {can('APPLICATION_UPDATE') && <IconButton label={`Edit ${row.applicationName}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'edit', row })} />}
              {can('APPLICATION_UPDATE') && <IconButton label={`${row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${row.applicationName}`} symbol={<SidebarIcon name="power" size={16} />} className={row.status === 'ACTIVE' ? 'is-success' : 'is-danger'} onClick={() => setDialog({ kind: 'status', row })} />}
            </>) },
        ]} />
      {dialog?.kind === 'create' && <ApplicationDialog projectId={projectId} onClose={close} onDone={reload} />}
      {dialog?.kind === 'edit' && <ApplicationDialog projectId={projectId} application={dialog.row} onClose={close} onDone={reload} />}
      {dialog?.kind === 'view' && <ViewDialog projectId={projectId} id={dialog.row.id} onClose={close} />}
      {dialog?.kind === 'status' && (
        <StatusDialog name={dialog.row.applicationName} status={dialog.row.status} onClose={close} onDone={reload}
          apply={(next) => applicationApi.setStatus(projectId, dialog.row.id, next)} />
      )}
    </>
  );
}
