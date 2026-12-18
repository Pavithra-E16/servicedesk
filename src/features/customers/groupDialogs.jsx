import { useState } from 'react';
import { Combobox } from '../../components/Combobox';
import { TextField } from '../../components/FormFields';
import { FormDialog } from '../../components/Modal';
import { Alert } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { applicationApi, groupApi } from '../../services/customerService';
import { label } from '../../utils/format';
import { UserSearch } from './common';

const roleOptions = ['SUPPORT_MEMBER', 'SUPPORT_LEAD'].map((r) => ({ value: r, label: label(r) }));

/**
 * Applications that are not in any application group yet. An application that already belongs to a group
 * (this one or another) is not offered, so every group only gets applications nobody else uses.
 */
export function AddApplicationsDialog({ projectId, groupId, onClose, onDone }) {
  const [selected, setSelected] = useState([]);
  const [q, setQ] = useState('');
  const used = useAsync(async () => {
    const groups = (await groupApi.search(projectId, { size: 100 })).content;
    const lists = await Promise.all(groups.map((g) => groupApi.applications(projectId, g.id)));
    return new Set(lists.flat().filter((l) => l.status === 'ACTIVE').map((l) => l.applicationId));
  }, [projectId]);
  const found = useAsync(
    () => applicationApi.search(projectId, { q: q || undefined, status: 'ACTIVE', size: 50 }).then((r) => r.content),
    [projectId, q]);
  return (
    <FormDialog title="Add application" submitLabel="Add" onClose={onClose} onSubmit={async () => {
      if (selected.length === 0) throw new Error('Choose at least one application');
      await groupApi.addApplications(projectId, groupId, selected.map((a) => a.id));
      toast.success('Applications added');
      onDone();
    }}>
      {(found.error || used.error) && <Alert type="error">{found.error || used.error}</Alert>}
      <Combobox multiple label="Applications" loading={found.loading || used.loading} value={selected} onChange={setSelected} onSearch={setQ}
        options={used.data ? (found.data ?? []).filter((a) => !used.data.has(a.id)) : []}
        getLabel={(a) => `${a.applicationName} (${a.applicationCode})`} getKey={(a) => a.id}
        emptyText="No unassigned applications. Create the application first in the Applications menu." />
    </FormDialog>
  );
}

export function AddSupportDialog({ projectId, groupId, existing, hasLead, onClose, onDone }) {
  const [selected, setSelected] = useState([]);
  const [roles, setRoles] = useState({});
  return (
    <FormDialog title="Add support member" submitLabel="Add" onClose={onClose} onSubmit={async () => {
      if (selected.length === 0) throw new Error('Choose at least one user');
      await groupApi.addSupport(projectId, groupId, selected.map((u) => ({ userId: u.id, supportRole: roles[u.id] ?? 'SUPPORT_MEMBER' })));
      toast.success('Support team updated');
      onDone();
    }}>
      <UserSearch projectId={projectId} purpose="SUPPORT" label="Internal users" value={selected} onChange={setSelected} exclude={existing} />
      {hasLead && <Alert>This group already has a support lead. To change the lead, edit a member's role.</Alert>}
      {selected.map((u) => (
        <TextField key={u.id} label={`Role of ${u.fullName}`} value={roles[u.id] ?? 'SUPPORT_MEMBER'}
          onChange={(e) => setRoles({ ...roles, [u.id]: e.target.value })} options={hasLead ? roleOptions.slice(0, 1) : roleOptions} />
      ))}
    </FormDialog>
  );
}

export function RoleDialog({ projectId, groupId, member, onClose, onDone }) {
  const [role, setRole] = useState(member.supportRole);
  return (
    <FormDialog title={`Role of ${member.fullName}`} onClose={onClose} onSubmit={async () => {
      await groupApi.setSupportRole(projectId, groupId, member.id, role);
      toast.success('Role updated');
      onDone();
    }}>
      <TextField label="Support role" value={role} onChange={(e) => setRole(e.target.value)} options={roleOptions} />
      {role === 'SUPPORT_LEAD' && member.supportRole !== 'SUPPORT_LEAD' && <Alert>The current lead becomes a support member.</Alert>}
    </FormDialog>
  );
}

