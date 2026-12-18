import { customerSection } from '../../utils/permissions';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ActiveBadge } from '../../components/Badges';
import { Combobox } from '../../components/Combobox';
import { DataTable } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { Loadable } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { customerApi, groupApi } from '../../services/customerService';
import { label } from '../../utils/format';

function Assignments({ projectId, userId }) {
  const state = useAsync(() => groupApi.assignmentsOf(projectId, userId), [projectId, userId]);
  return (
    <Loadable state={state}>{(rows) => (
      <DataTable rows={rows} getRowId={(r) => r.memberId} emptyMessage="Not on any support team" columns={[
        { field: 'groupName', headerName: 'Application group', minWidth: 220, renderCell: ({ row }) => <Link to={`/projects/${projectId}/application-groups/${row.groupId}`}>{row.groupName}</Link> },
        { field: 'supportRole', headerName: 'Support role', width: 170, valueFormatter: (v) => label(v) },
        { field: 'groupStatus', headerName: 'Group status', width: 130, renderCell: ({ row }) => <ActiveBadge active={row.groupStatus === 'ACTIVE'} /> },
      ]} />
    )}</Loadable>
  );
}

/** Searching other users needs APPLICATION_GROUP_SUPPORT_ADD; without it people see their own groups. */
function PickUser({ projectId, value, onChange }) {
  const [q, setQ] = useState('');
  const users = useAsync(
    () => customerApi.searchUsers(projectId, { purpose: 'SUPPORT', q: q || undefined, size: 20 }).then((r) => r.content),
    [projectId, q]);
  return (
    <div className="card card-body mb">
      <Combobox label="Support user" loading={users.loading} options={users.data ?? []} value={value} onChange={onChange} onSearch={setQ}
        getLabel={(u) => u.fullName} getKey={(u) => u.id} emptyText="No users" />
    </div>
  );
}

export function SupportAssignmentsPage() {
  const { projectId, project, can, me } = useProject();
  const [search] = useSearchParams();
  const canSearch = can('APPLICATION_GROUP_SUPPORT_ADD');
  const fromLink = Number(search.get('user')) || null;
  const [user, setUser] = useState(fromLink ? { id: fromLink, fullName: search.get('name') ?? `User #${fromLink}` } : canSearch ? null : me);
  return (
    <>
      <PageHeader title="Support assignments" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: customerSection(can) }, { label: 'Support Assignments' }]} />
      {canSearch && <PickUser projectId={projectId} value={user} onChange={setUser} />}
      {user ? (
        <>
          <h2 className="card-title">{user.fullName}</h2>
          <Assignments key={user.id} projectId={projectId} userId={user.id} />
        </>
      ) : <p className="muted">Choose a support user to see their application groups.</p>}
    </>
  );
}
