import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Chip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { DataTable } from '../../components/DataTable';
import { FormSelect, FormText } from '../../components/FormFields';
import { ConfirmDialog, FormDialog, FormPage, Modal, submitForm } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { PERMISSION_GROUPS } from '../../constants';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { roleApi } from '../../services/roleService';
import { label } from '../../utils/format';
import { roleSchema } from '../../validation/schemas';

function grouped(codes) {
  let rest = codes;
  return PERMISSION_GROUPS.map(([name, match]) => {
    const mine = rest.filter(match);
    rest = rest.filter((c) => !match(c));
    return [name, mine];
  }).filter(([, list]) => list.length > 0);
}

function RoleDialog({ role, onClose, onDone, Shell = FormDialog, ...shell }) {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(roleSchema),
    defaultValues: { code: role?.code ?? '', name: role?.name ?? '', description: role?.description ?? '', scope: role?.scope ?? 'PROJECT' },
  });
  return (
    <Shell {...shell} title={role ? 'Edit role' : 'Create custom role'} onClose={onClose} onSubmit={submitForm(handleSubmit, async (v) => {
      if (role) await roleApi.update(role.id, { name: v.name, description: v.description });
      else await roleApi.create(v);
      toast.success('Role saved');
      onDone();
    })}>
      <FormText control={control} name="code" label="Role code" required disabled={!!role} />
      <FormText control={control} name="name" label="Role name" required />
      <FormText control={control} name="description" label="Description" />
      {!role && <FormSelect control={control} name="scope" label="Scope" options={['PROJECT', 'GLOBAL']} />}
    </Shell>
  );
}

export function RoleCreatePage() {
  const navigate = useNavigate();
  return <RoleDialog Shell={FormPage} crumbs={[{ label: 'Administration' }, { label: 'Roles', to: '/admin/roles' }, { label: 'New role' }]}
    onClose={() => navigate('/admin/roles')} onDone={() => {}} />;
}

/** manage=false gives the read-only list project administrators see. */
export function RolesPage({ manage }) {
  const { can } = usePermissions();
  const navigate = useNavigate();
  const editable = manage && can('ROLE_MANAGE');
  const state = useAsync(() => roleApi.list(), []);
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  return (
    <>
      <PageHeader title={manage ? 'Role management' : 'Project roles'} crumbs={[{ label: manage ? 'Administration' : 'Project' }, { label: 'Roles' }]} />
      <Loadable state={state}>{(roles) => (
        <>
          <DataTable rows={manage ? roles : roles.filter((r) => r.scope === 'PROJECT')} exportName="Roles"
            actions={editable && <Button variant="primary" icon="＋" onClick={() => navigate('/admin/roles/new')}>Add Role</Button>} columns={[
              { field: 'name', headerName: 'Role', minWidth: 180 },
              { field: 'code', headerName: 'Code', width: 180 },
              { field: 'scope', headerName: 'Scope', width: 100, valueFormatter: (v) => label(v) },
              { field: 'systemRole', headerName: 'Kind', width: 110, valueGetter: (_, r) => (r.systemRole ? 'Built-in' : 'Custom'), renderCell: ({ row }) => <Chip>{row.systemRole ? 'Built-in' : 'Custom'}</Chip> },
              { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => editable ? (
                <>
                  <IconButton label={`Edit ${row.name}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setDialog({ kind: 'edit', role: row })} />
                  <IconButton label={`Permissions of ${row.name}`} symbol={<SidebarIcon name="key" size={16} />} onClick={() => navigate(`/admin/permissions?roleId=${row.id}`)} />
                  {!row.systemRole && <IconButton label={`Delete ${row.name}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDialog({ kind: 'delete', role: row })} />}
                </>) : <IconButton label={`View permissions of ${row.name}`} symbol={<SidebarIcon name="eye" size={16} />} onClick={() => setDialog({ kind: 'view', role: row })} /> },
            ]} />
          {dialog?.kind === 'edit' && <RoleDialog role={dialog.role} onClose={close} onDone={state.reload} />}
          {dialog?.kind === 'delete' && (
            <ConfirmDialog title={`Delete ${dialog.role.name}`} confirmLabel="Delete" danger
              message="A custom role can only be deleted while nobody holds it."
              onClose={close} onConfirm={async () => { await roleApi.remove(dialog.role.id); toast.success('Role deleted'); void state.reload(); }} />
          )}
          {dialog?.kind === 'view' && (
            <Modal title={dialog.role.name} onClose={close}>
              <div className="stack">
                {grouped(dialog.role.permissions).map(([group, codes]) => (
                  <div key={group}><h3 className="card-title">{group}</h3>
                    <div className="row">{codes.map((c) => <Chip key={c}>{label(c)}</Chip>)}</div></div>))}
              </div>
            </Modal>
          )}
        </>
      )}</Loadable>
    </>
  );
}

export { PermissionsPage } from './PermissionMatrix';
