import { customerSection } from '../../utils/permissions';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActiveBadge, CodeChip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { DataTable } from '../../components/DataTable';
import { Fields } from '../../components/Fields';
import { ConfirmDialog } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Loadable } from '../../components/States';
import { Tabs } from '../../components/Tabs';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { groupApi } from '../../services/customerService';
import { formatDateTime, label } from '../../utils/format';
import { History, statusColumn } from './common';
import { GroupDialog } from './dialogs';
import { AddApplicationsDialog, AddSupportDialog, RoleDialog } from './groupDialogs';

export function GroupPage() {
  const params = useParams();
  const groupId = Number(params.groupId);
  const { projectId, project, can } = useProject();
  const navigate = useNavigate();
  const state = useAsync(() => groupApi.get(projectId, groupId), [projectId, groupId]);
  const [tab, setTab] = useState('applications');
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const reload = () => { void state.reload(); };
  const base = `/projects/${projectId}`;
  return (
    <Loadable state={state}>{({ group, applications, supportMembers }) => {
      const apps = (applications ?? []).filter((a) => a.status === 'ACTIVE');
      const team = (supportMembers ?? []).filter((m) => m.status === 'ACTIVE');
      return (
        <>
          <PageHeader title={group.groupName} onBack={() => navigate(`${base}/application-groups`)}
            crumbs={[{ label: project.code, to: `${base}/dashboard` }, { label: customerSection(can) }, { label: 'Application Groups', to: `${base}/application-groups` }, { label: group.groupName }]}
            actions={can('APPLICATION_GROUP_UPDATE') && <Button icon="✎" onClick={() => setDialog({ kind: 'edit' })}>Edit</Button>} />
          <div className="card card-body mb">
            <Fields items={[['Business users', group.customerCount], ['Group code', group.groupCode], ['Status', <ActiveBadge active={group.status === 'ACTIVE'} />], ['Description', group.description || '—']]} />
          </div>
          <Tabs value={tab} onChange={setTab} tabs={[['applications', 'Applications'], can('APPLICATION_GROUP_SUPPORT_VIEW') && ['support', 'Support Team'], can('AUDIT_VIEW') && ['history', 'History']]} />
          {tab === 'applications' && (
            <DataTable rows={apps} getRowId={(a) => a.associationId} emptyMessage="No applications in this group"
              actions={can('APPLICATION_GROUP_APPLICATION_MANAGE') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'addApps' })}>Add Application</Button>}
              columns={[
                { field: 'applicationName', headerName: 'Application', minWidth: 200 },
                { field: 'applicationCode', headerName: 'Code', width: 160, renderCell: ({ row }) => <CodeChip value={row.applicationCode} /> },
                { field: 'applicationStatus', headerName: 'Status', width: 120, valueGetter: (_, r) => label(r.applicationStatus), renderCell: ({ row }) => <ActiveBadge active={row.applicationStatus === 'ACTIVE'} /> },
                { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => can('APPLICATION_GROUP_APPLICATION_MANAGE') && (
                  <IconButton label={`Remove ${row.applicationName}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'removeApp', row })} />) },
              ]} />
          )}
          {tab === 'support' && (
            <DataTable rows={team} emptyMessage="No support members in this group"
              actions={can('APPLICATION_GROUP_SUPPORT_ADD') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'addSupport' })}>Add Support Member</Button>}
              columns={[
                { field: 'fullName', headerName: 'Support member', minWidth: 180 },
                { field: 'email', headerName: 'Email', minWidth: 200 },
                { field: 'supportRole', headerName: 'Support role', width: 160, valueFormatter: (v) => label(v) },
                statusColumn,
                { field: 'addedDate', headerName: 'Added date', width: 170, valueFormatter: (v) => formatDateTime(v) },
                { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
                  <>
                    <IconButton label={`Groups of ${row.fullName}`} symbol={<SidebarIcon name="eye" size={16} />} onClick={() => navigate(`${base}/support-assignments?user=${row.userId}&name=${encodeURIComponent(row.fullName)}`)} />
                    {can('APPLICATION_GROUP_SUPPORT_UPDATE') && <IconButton label={`Change role of ${row.fullName}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'role', row })} />}
                    {can('APPLICATION_GROUP_SUPPORT_REMOVE') && <IconButton label={`Remove ${row.fullName}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'removeSupport', row })} />}
                  </>) },
              ]} />
          )}
          {tab === 'history' && <History projectId={projectId} records={{
            APPLICATION_GROUP: new Set([groupId]),
            GROUP_APPLICATION: new Set((applications ?? []).map((a) => a.associationId)),
            SUPPORT_MEMBER: new Set((supportMembers ?? []).map((m) => m.id)),
          }} />}

          {dialog?.kind === 'edit' && <GroupDialog projectId={projectId} group={group} onClose={close} onDone={reload} />}
          {dialog?.kind === 'addApps' && <AddApplicationsDialog projectId={projectId} groupId={groupId} onClose={close} onDone={reload} />}
          {dialog?.kind === 'removeApp' && (
            <ConfirmDialog title={`Remove ${dialog.row.applicationName}`} confirmLabel="Remove" message={`Remove this application from ${group.groupName}? The application itself is kept.`}
              onClose={close} onConfirm={async () => { await groupApi.removeApplication(projectId, groupId, dialog.row.associationId); toast.success('Application removed'); reload(); }} />
          )}
          {dialog?.kind === 'addSupport' && <AddSupportDialog projectId={projectId} groupId={groupId} existing={new Set(team.map((m) => m.userId))}
            hasLead={team.some((m) => m.supportRole === 'SUPPORT_LEAD')} onClose={close} onDone={reload} />}
          {dialog?.kind === 'role' && <RoleDialog projectId={projectId} groupId={groupId} member={dialog.row} onClose={close} onDone={reload} />}
          {dialog?.kind === 'removeSupport' && (
            <ConfirmDialog title={`Remove ${dialog.row.fullName}`} confirmLabel="Remove" message={`Remove ${dialog.row.fullName} from ${group.groupName} only? Their other groups are not affected.`}
              onClose={close} onConfirm={async () => { await groupApi.removeSupport(projectId, groupId, dialog.row.id); toast.success('Support member removed'); reload(); }} />
          )}
        </>
      );
    }}</Loadable>
  );
}
