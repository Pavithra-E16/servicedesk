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
import { formatDateTime, label } from '../../utils/format';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { groupApi, customerApi } from '../../services/customerService';
import { History, statusColumn } from './common';
import { AddApplicationsDialog, AddSupportDialog, RoleDialog } from './groupDialogs';
import { AssignGroupsDialog, CustomerDialog } from './dialogs';

function Groups({ projectId, customer, groups, can, onChanged }) {
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  const manage = can('APPLICATION_GROUP_CUSTOMER_MANAGE');
  const rows = groups.map((g) => g.group);
  return (
    <>
      <DataTable rows={rows} emptyMessage="No application groups assigned yet"
        actions={manage && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'assign' })}>Assign Application Groups</Button>}
        columns={[
          { field: 'groupName', headerName: 'Application group', minWidth: 180 },
          { field: 'groupCode', headerName: 'Group code', width: 130, renderCell: ({ row }) => <CodeChip value={row.groupCode} /> },
          { field: 'applicationCount', headerName: 'Applications', width: 120 },
          { field: 'supportMemberCount', headerName: 'Support team', width: 120, valueGetter: (_, r) => r.supportMemberCount ?? '—' },
          statusColumn,
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              {manage && <IconButton label={`Unassign ${row.groupName}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'unassign', row })} />}
            </>) },
        ]} />
      {dialog?.kind === 'assign' && <AssignGroupsDialog projectId={projectId} customerId={customer.id} existing={new Set(rows.map((g) => g.id))} onClose={close} onDone={onChanged} />}
      {dialog?.kind === 'unassign' && (
        <ConfirmDialog title={`Unassign ${dialog.row.groupName}`} confirmLabel="Unassign"
          message={`Unassign ${dialog.row.groupName} from ${customer.customerName}? Existing tickets keep their data. New tickets can no longer use this group. The group itself is kept.`}
          onClose={close} onConfirm={async () => { await customerApi.unassignGroup(projectId, customer.id, dialog.row.id); toast.success('Application group unassigned'); onChanged(); }} />
      )}
    </>
  );
}

/** One card per assigned group. Applications and the support team belong to the group, so a change here applies to every user the group is assigned to. */
function GroupSections({ projectId, groups, can, onChanged, kind }) {
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  if (groups.length === 0) return <p className="muted">No application groups assigned yet. Assign one in the Application Groups tab first.</p>;
  return (
    <div className="stack">
      <p className="muted small">These belong to the group and are shared by every business user the group is assigned to.</p>
      {groups.map(({ group, applications, supportMembers }) => {
        const apps = (applications ?? []).filter((a) => a.status === 'ACTIVE');
        const team = (supportMembers ?? []).filter((m) => m.status === 'ACTIVE');
        return (
          <div key={group.id}>
            <h3 className="card-title">{group.groupName} <CodeChip value={group.groupCode} /></h3>
            {kind === 'applications' ? (
              <DataTable rows={apps} getRowId={(a) => a.associationId} emptyMessage="No applications in this group"
                actions={can('APPLICATION_GROUP_APPLICATION_MANAGE') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'addApps', group, apps })}>Add Application</Button>}
                columns={[
                  { field: 'applicationName', headerName: 'Application', minWidth: 200 },
                  { field: 'applicationCode', headerName: 'Code', width: 160, renderCell: ({ row }) => <CodeChip value={row.applicationCode} /> },
                  { field: 'applicationStatus', headerName: 'Status', width: 120, valueGetter: (_, r) => label(r.applicationStatus), renderCell: ({ row }) => <ActiveBadge active={row.applicationStatus === 'ACTIVE'} /> },
                  { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => can('APPLICATION_GROUP_APPLICATION_MANAGE') && (
                    <IconButton label={`Remove ${row.applicationName} from ${group.groupName}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'removeApp', group, row })} />) },
                ]} />
            ) : (
              <DataTable rows={team} emptyMessage="No support members in this group"
                actions={can('APPLICATION_GROUP_SUPPORT_ADD') && <Button variant="primary" icon="＋" onClick={() => setDialog({ kind: 'addSupport', group, team })}>Add Support Member</Button>}
                columns={[
                  { field: 'fullName', headerName: 'Support member', minWidth: 180 },
                  { field: 'email', headerName: 'Email', minWidth: 200 },
                  { field: 'supportRole', headerName: 'Support role', width: 160, valueFormatter: (v) => label(v) },
                  { field: 'addedDate', headerName: 'Added date', width: 170, valueFormatter: (v) => formatDateTime(v) },
                  { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
                    <>
                      {can('APPLICATION_GROUP_SUPPORT_UPDATE') && <IconButton label={`Change role of ${row.fullName} in ${group.groupName}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'role', group, row })} />}
                      {can('APPLICATION_GROUP_SUPPORT_REMOVE') && <IconButton label={`Remove ${row.fullName} from ${group.groupName}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'removeSupport', group, row })} />}
                    </>) },
                ]} />
            )}
          </div>
        );
      })}
      {dialog?.kind === 'addApps' && <AddApplicationsDialog projectId={projectId} groupId={dialog.group.id} onClose={close} onDone={onChanged} />}
      {dialog?.kind === 'removeApp' && (
        <ConfirmDialog title={`Remove ${dialog.row.applicationName}`} confirmLabel="Remove" message={`Remove this application from ${dialog.group.groupName}? The application itself is kept.`}
          onClose={close} onConfirm={async () => { await groupApi.removeApplication(projectId, dialog.group.id, dialog.row.associationId); toast.success('Application removed'); onChanged(); }} />
      )}
      {dialog?.kind === 'addSupport' && <AddSupportDialog projectId={projectId} groupId={dialog.group.id} existing={new Set(dialog.team.map((m) => m.userId))}
        hasLead={dialog.team.some((m) => m.supportRole === 'SUPPORT_LEAD')} onClose={close} onDone={onChanged} />}
      {dialog?.kind === 'role' && <RoleDialog projectId={projectId} groupId={dialog.group.id} member={dialog.row} onClose={close} onDone={onChanged} />}
      {dialog?.kind === 'removeSupport' && (
        <ConfirmDialog title={`Remove ${dialog.row.fullName}`} confirmLabel="Remove" message={`Remove ${dialog.row.fullName} from ${dialog.group.groupName} only? Their other groups are not affected.`}
          onClose={close} onConfirm={async () => { await groupApi.removeSupport(projectId, dialog.group.id, dialog.row.id); toast.success('Support member removed'); onChanged(); }} />
      )}
    </div>
  );
}

export function CustomerDetailPage() {
  const customerId = Number(useParams().customerId);
  const { projectId, project, can } = useProject();
  const navigate = useNavigate();
  const state = useAsync(() => customerApi.get(projectId, customerId), [projectId, customerId]);
  const [tab, setTab] = useState('groups');
  const [editing, setEditing] = useState(false);
  const reload = () => { void state.reload(); };
  const base = `/projects/${projectId}`;
  return (
    <Loadable state={state}>{({ customer, user, users, applicationGroups }) => (
      <>
        <PageHeader title={customer.customerName} onBack={() => navigate(`${base}/customers`)}
          crumbs={[{ label: project.code, to: `${base}/dashboard` }, { label: customerSection(can) }, { label: 'Customers', to: `${base}/customers` }, { label: customer.customerName, to: `${base}/customers/${customerId}` }, { label: tab === 'history' ? 'History' : tab === 'applications' ? 'Applications' : tab === 'support' ? 'Support Team' : 'Application Groups' }]}
          actions={can('CUSTOMER_UPDATE') && <Button icon="✎" onClick={() => setEditing(true)}>Edit</Button>} />
        <div className="card card-body mb">
          <Fields items={[['Business user', customer.fullName ?? customer.customerName], ['Username', customer.username ?? '—'], ['Customer code', customer.customerCode], ['Status', <ActiveBadge active={customer.status === 'ACTIVE'} />],
            ['Contact email', customer.contactEmail || '—'], ['Contact phone', customer.contactPhone || '—'],
            ['Address', customer.address || '—'], ['Description', customer.description || '—']]} />
        </div>
        <Tabs value={tab} onChange={setTab} tabs={[['groups', 'Application Groups'], can('APPLICATION_GROUP_VIEW') && ['applications', 'Applications'], can('APPLICATION_GROUP_SUPPORT_VIEW') && ['support', 'Support Team'], can('AUDIT_VIEW') && ['history', 'History']]} />
        {tab === 'groups' && <Groups projectId={projectId} customer={customer} groups={applicationGroups ?? []} can={can} onChanged={reload} />}
        {tab === 'applications' && <GroupSections kind="applications" projectId={projectId} groups={(applicationGroups ?? []).filter((g) => g.group.status === 'ACTIVE')} can={can} onChanged={reload} />}
        {tab === 'support' && <GroupSections kind="support" projectId={projectId} groups={(applicationGroups ?? []).filter((g) => g.group.status === 'ACTIVE')} can={can} onChanged={reload} />}
        {tab === 'history' && <History projectId={projectId} records={{
          CUSTOMER: new Set([customerId]),
          CUSTOMER_USER: new Set((users ?? (user ? [user] : [])).map((u) => u.id)),
          APPLICATION_GROUP: new Set((applicationGroups ?? []).map((g) => g.group.id)),
        }} />}
        {editing && <CustomerDialog projectId={projectId} customer={customer} onClose={() => setEditing(false)} onDone={reload} />}
      </>
    )}</Loadable>
  );
}
