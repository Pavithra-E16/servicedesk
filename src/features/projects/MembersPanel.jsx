import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActiveBadge, Chip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { Combobox } from '../../components/Combobox';
import { DataTable } from '../../components/DataTable';
import { TextField } from '../../components/FormFields';
import { ConfirmDialog, FormDialog, FormPage } from '../../components/Modal';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert, Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { memberApi } from '../../services/memberService';
import { roleApi } from '../../services/roleService';
import { userApi } from '../../services/userService';
import { useAppDispatch, useAppSelector } from '../../store';
import { reloadSession } from '../../store/slices/authSlice';
import { label } from '../../utils/format';
import { effectivePermissions } from '../../utils/permissions';

/** Permissions for the project being managed, which need not be the selected one. */
function useMemberPermissions(projectId) {
  const me = useAppSelector((s) => s.auth.me);
  const granted = effectivePermissions(me, projectId);
  return { me, can: (p) => granted.has(p) };
}

function MemberDialog({ projectId, member, roles, onClose, onDone, Shell = FormDialog, ...shell }) {
  const { can } = useMemberPermissions(projectId);
  const [selected, setSelected] = useState(member?.roles.map((r) => r.role) ?? []);
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState('');
  const [q, setQ] = useState('');
  const canSearch = can('USER_MANAGE');
  const users = useAsync(() => (canSearch && !member ? userApi.search({ q: q || undefined, active: true, size: 20 }).then((r) => r.content) : Promise.resolve([])), [q]);
  // Roles that manage members are administrator roles: only PROJECT_ADMIN_ASSIGN may grant them.
  const grantable = roles.filter((r) => r.scope === 'PROJECT' && (can('PROJECT_ADMIN_ASSIGN') || !r.permissions.includes('MEMBER_MANAGE')));
  const roleName = (code) => roles.find((r) => r.code === code)?.name ?? code;
  return (
    <Shell {...shell} title={member ? `Roles of ${member.fullName}` : 'Add user to project'} onClose={onClose} onSubmit={async () => {
      const id = member?.userId ?? user?.id ?? Number(userId);
      if (!id) throw new Error('Choose a user');
      if (selected.length === 0) throw new Error('Choose at least one role');
      if (member) await memberApi.setRoles(projectId, id, selected);
      else await memberApi.add(projectId, id, selected);
      toast.success('Membership saved');
      onDone();
    }}>
      {!member && (canSearch ? (
        <Combobox label="User" options={users.data ?? []} value={user} onChange={setUser} onSearch={setQ}
          getLabel={(u) => `${u.fullName} (${u.username})`} getKey={(u) => u.id} />
      ) : (
        <>
          <Alert>Searching users needs the global USER_MANAGE permission. Ask a super administrator for the user's ID.</Alert>
          <TextField label="User ID" type="number" value={userId} onChange={(e) => setUserId(e.target.value)} />
        </>
      ))}
      <Combobox multiple label="Project roles" options={grantable.map((r) => r.code)} value={selected} onChange={setSelected} getLabel={roleName} />
    </Shell>
  );
}

export function AddMemberForm({ projectId, backTo, crumbs }) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const roles = useAsync(() => roleApi.list(), []);
  return (
    <Loadable state={roles}>{(list) => (
      <MemberDialog projectId={projectId} roles={list} Shell={FormPage} crumbs={crumbs}
        onClose={() => navigate(backTo)} onDone={() => void dispatch(reloadSession())} />
    )}</Loadable>
  );
}

export function MembersPanel({ projectId, addPath }) {
  const { can } = useMemberPermissions(projectId);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const state = useAsync(async () => {
    const [members, roles] = await Promise.all([memberApi.list(projectId), roleApi.list()]);
    return { members, roles };
  }, [projectId]);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const manage = can('MEMBER_MANAGE');
  const changed = () => { void state.reload(); void dispatch(reloadSession()); };
  return (
    <Loadable state={state}>{({ members, roles }) => {
      const isAdmin = (m) => m.roles.some((r) => roles.find((x) => x.code === r.role)?.permissions.includes('MEMBER_MANAGE'));
      const mayChange = (m) => manage && (!isAdmin(m) || can('PROJECT_ADMIN_ASSIGN'));
      return (
        <>
          {/* The backend has no membership activate/deactivate; removing the membership is the only option. */}
          <DataTable rows={members} getRowId={(m) => m.userId} emptyMessage="No members yet" exportName="Project members"
            actions={manage && addPath && <Button variant="primary" icon="＋" onClick={() => navigate(addPath)}>Add Member</Button>} columns={[
              { field: 'fullName', headerName: 'User name', minWidth: 160 },
              { field: 'email', headerName: 'Email', minWidth: 180 },
              { field: 'roles', headerName: 'Project roles', minWidth: 200, valueGetter: (_, r) => r.roles.map((x) => label(x.role)).join(', '), renderCell: ({ row }) =>
                <span className="row">{row.roles.map((r) => <Chip key={r.role}>{label(r.role)}</Chip>)}</span> },
              { field: 'active', headerName: 'Account', width: 105, valueGetter: (_, r) => (r.active ? 'Active' : 'Inactive'), renderCell: ({ row }) => <ActiveBadge active={row.active} /> },
              { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => mayChange(row) && (
                <>
                  <IconButton label={`Change roles of ${row.fullName ?? 'member'}`} symbol={<SidebarIcon name="shield" size={16} />} onClick={() => setEditing(row)} />
                  <IconButton label={`Remove ${row.fullName ?? 'member'}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setRemoving(row)} />
                </>) },
            ]} />
          {editing && <MemberDialog projectId={projectId} roles={roles} member={editing} onClose={() => setEditing(null)} onDone={changed} />}
          {removing && <ConfirmDialog title="Remove member" confirmLabel="Remove" message={`Remove ${removing.fullName} from this project? Their account is kept.`}
            onClose={() => setRemoving(null)} onConfirm={async () => { await memberApi.remove(projectId, removing.userId); toast.success('Member removed'); changed(); }} />}
        </>
      );
    }}</Loadable>
  );
}
