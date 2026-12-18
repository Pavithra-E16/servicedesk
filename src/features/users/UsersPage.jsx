import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ActiveBadge, Chip, CodeChip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { Combobox } from '../../components/Combobox';
import { ServerTable } from '../../components/DataTable';
import { Fields } from '../../components/Fields';
import { FormPassword, FormText, TextField } from '../../components/FormFields';
import { ConfirmDialog, FormDialog, FormPage, submitForm } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert, Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { errorMessage } from '../../services/apiClient';
import { memberApi } from '../../services/memberService';
import { roleApi } from '../../services/roleService';
import { userApi } from '../../services/userService';
import { useAppSelector } from '../../store';
import { formatDateTime, label } from '../../utils/format';
import { createUserSchema, editUserSchema } from '../../validation/schemas';
import { DeleteUserDialog } from './DeleteUserDialog';

function UserForm({ onClose }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(createUserSchema), defaultValues: { email: '', fullName: '', password: '' } });
  const projects = useAppSelector((s) => s.project.items);
  const roles = useAsync(() => roleApi.list(), []);
  const [roleCode, setRoleCode] = useState('');
  const [projectId, setProjectId] = useState('');
  const role = (roles.data ?? []).find((r) => r.code === roleCode);
  const needsProject = role?.scope === 'PROJECT';
  return (
    <FormPage title="Create user" crumbs={[{ label: 'Administration' }, { label: 'Users', to: '/admin/users' }, { label: 'New user' }]} onClose={onClose}
      onSubmit={submitForm(handleSubmit, async (v) => {
        if (needsProject && !projectId) throw new Error('Choose the project this role applies to');
        const created = await userApi.create(v);
        try {
          if (role?.scope === 'GLOBAL') await userApi.setGlobalRoles(created.id, [role.code]);
          else if (role) await memberApi.add(Number(projectId), created.id, [role.code]);
        } catch (e) {
          throw new Error(`User created, but the role could not be assigned: ${errorMessage(e)}`);
        }
        toast.success('User created');
      })}>
      <FormText control={control} name="email" label="Email" type="email" autoComplete="off" hint="The user signs in with this email." required />
      <FormText control={control} name="fullName" label="Full name" required />
      <FormPassword control={control} name="password" label="Initial password" autoComplete="new-password" />
      <TextField label="Role" value={roleCode} placeholderOption="Select role" onChange={(e) => setRoleCode(e.target.value)}
        options={(roles.data ?? []).map((r) => ({ value: r.code, label: `${r.name} (${label(r.scope)})` }))} />
      <TextField label="Project" value={projectId} placeholderOption={needsProject ? 'Choose a project' : 'None'} disabled={!needsProject}
        onChange={(e) => setProjectId(e.target.value)}
        options={projects.map((p) => ({ value: String(p.id), label: `${p.code} — ${p.name}` }))} />
    </FormPage>
  );
}

export function UserCreatePage() {
  const navigate = useNavigate();
  return <UserForm onClose={() => navigate('/admin/users')} />;
}

function EditUserDialog({ user, onClose, onDone }) {
  const { control, handleSubmit } = useForm({ resolver: zodResolver(editUserSchema), defaultValues: { email: user.email, fullName: user.fullName, newPassword: '' } });
  return (
    <FormDialog title={`Edit ${user.username}`} onClose={onClose} onSubmit={submitForm(handleSubmit, async (v) => {
      await userApi.update(user.id, { ...v, newPassword: v.newPassword || undefined });
      toast.success('User updated');
      onDone();
    })}>
      <FormText control={control} name="fullName" label="Full name" required />
      <FormText control={control} name="email" label="Email" type="email" required />
      <FormPassword control={control} name="newPassword" label="New password (leave blank to keep)" autoComplete="new-password" />
    </FormDialog>
  );
}

function UserDetailsDialog({ user, onClose }) {
  const { can } = usePermissions();
  const projects = useAppSelector((s) => s.project.items);
  const memberships = useAsync(() => userApi.projects(user.id), [user.id]);
  const roles = useAsync(() => roleApi.list(), []);
  const [projectId, setProjectId] = useState('');
  const [projectRoles, setProjectRoles] = useState([]);
  const [globalRoles, setGlobalRoles] = useState([]);
  const [changeGlobal, setChangeGlobal] = useState(false);
  const names = (scope) => (roles.data ?? []).filter((r) => r.scope === scope).map((r) => r.code);
  const assignable = can('MEMBER_MANAGE') && user.active;
  return (
    <FormDialog title={user.fullName} submitLabel="Done" onClose={onClose} onSubmit={async () => {
      if (projectId) {
        if (projectRoles.length === 0) throw new Error('Choose at least one project role');
        await memberApi.add(Number(projectId), user.id, projectRoles);
        toast.success('User assigned to project');
      }
      if (changeGlobal) {
        await userApi.setGlobalRoles(user.id, globalRoles);
        toast.success('Global roles replaced');
      }
    }}>
      <Fields items={[['User ID', user.id], ['Username', user.username], ['Email', user.email], ['Status', user.active ? 'Active' : 'Inactive'], ['Created', formatDateTime(user.createdDate)]]} />
      <h3>Assigned projects</h3>
      <Loadable state={memberships}>{(list) => list.length === 0 ? <p className="muted">None</p> : list.map((m) => (
        <div key={m.projectId} className="row">
          <span>{m.projectCode} — {m.projectName}</span>
          {m.roles.map((r) => <Chip key={r}>{label(r)}</Chip>)}
        </div>))}</Loadable>
      {assignable && (
        <>
          <TextField label="Assign to another project" value={projectId} onChange={(e) => setProjectId(e.target.value)} placeholderOption="None"
            options={projects.filter((p) => !memberships.data?.some((m) => m.projectId === p.id)).map((p) => ({ value: String(p.id), label: `${p.code} — ${p.name}` }))} />
          {projectId && <Combobox multiple label="Roles" options={names('PROJECT')} value={projectRoles} onChange={setProjectRoles} getLabel={(c) => label(c)} />}
        </>
      )}
      {can('ROLE_MANAGE') && user.active && (
        changeGlobal ? (
          <>
            {/* The API cannot read a user's current global roles, so this is an explicit replace. */}
            <Alert type="warning">This replaces all of the user's global roles. Their current global roles cannot be read from the API. An empty selection removes them all.</Alert>
            <Combobox multiple label="Global roles" options={names('GLOBAL')} value={globalRoles} onChange={setGlobalRoles} getLabel={(c) => label(c)} />
          </>
        ) : <div><Button variant="link" onClick={() => setChangeGlobal(true)}>Replace global roles…</Button></div>
      )}
    </FormDialog>
  );
}

export function UsersPage() {
  const { me } = usePermissions();
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState(null);
  const reload = () => setVersion((v) => v + 1);
  const close = () => setDialog(null);
  return (
    <>
      <PageHeader title="User management" crumbs={[{ label: 'Administration' }, { label: 'Users' }]} />
      <ServerTable queryKey={`${version}`} onRowClick={(user) => setDialog({ kind: 'view', user })}
        load={(page) => userApi.search(page)} searchPlaceholder="Search by name, username, email, status…" exportName="Users"
        actions={<Button variant="primary" icon="＋" onClick={() => navigate('/admin/users/new')}>Add User</Button>}
        columns={[
          { field: 'fullName', headerName: 'Name', minWidth: 170, sortable: true },
          { field: 'username', headerName: 'Username', width: 160, sortable: true, renderCell: ({ row }) => <CodeChip value={row.username} /> },
          { field: 'email', headerName: 'Email', minWidth: 200, sortable: true },
          { field: 'active', headerName: 'Account status', width: 150, valueGetter: (_, r) => (r.active ? 'Active' : 'Inactive'), renderCell: ({ row }) => <ActiveBadge active={row.active} /> },
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`Projects and roles of ${row.username}`} symbol={<SidebarIcon name="users" size={16} />} onClick={() => setDialog({ kind: 'view', user: row })} />
              <IconButton label={`Edit ${row.username}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'edit', user: row })} />
              {row.id !== me.id && <IconButton label={`${row.active ? 'Deactivate' : 'Activate'} ${row.username}`} symbol={<SidebarIcon name="power" size={16} />} className={row.active ? 'is-success' : 'is-danger'} onClick={() => setDialog({ kind: 'status', user: row })} />}
              {row.id !== me.id && <IconButton label={`Delete ${row.username}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'delete', user: row })} />}
            </>) },
        ]} />
      {dialog?.kind === 'edit' && <EditUserDialog user={dialog.user} onClose={close} onDone={reload} />}
      {dialog?.kind === 'view' && <UserDetailsDialog user={dialog.user} onClose={close} />}
      {dialog?.kind === 'delete' && <DeleteUserDialog user={dialog.user} onClose={close} onDone={reload} />}
      {dialog?.kind === 'status' && (
        <ConfirmDialog title={`${dialog.user.active ? 'Deactivate' : 'Activate'} ${dialog.user.username}`} confirmLabel="Confirm"
          message={dialog.user.active ? 'The user is signed out and can no longer log in. All tickets, worklogs, attachments and history are kept.' : 'The user will be able to log in again.'}
          onClose={close} onConfirm={async () => {
            const deactivating = dialog.user.active;
            await userApi.setStatus(dialog.user.id, !deactivating);
            toast.success(deactivating ? `User ${dialog.user.username} was deactivated. All history was kept.` : `User ${dialog.user.username} was activated`);
            reload();
          }} />
      )}
    </>
  );
}
