import { useState } from 'react';
import { Combobox } from '../../../components/Combobox';
import { TextField } from '../../../components/FormFields';
import { FormDialog } from '../../../components/Modal';
import { Alert } from '../../../components/States';
import { useAsync } from '../../../hooks/useAsync';
import { usePermissions } from '../../../hooks/useProject';
import { ticketApi } from '../../../services/ticketService';
import { eligibleDevelopers } from './eligibleDevelopers';

export function AssignDialog({ ticket, onClose, onDone }) {
  const reassign = !!ticket.assignedTo;
  const { can } = usePermissions();
  const groupName = ticket.customerContext?.applicationGroupName;
  const developers = useAsync(async () => {
    const [eligible, team] = await Promise.all([
      eligibleDevelopers(ticket.projectId),
      ticket.customerContext?.applicationGroupId && can('APPLICATION_GROUP_SUPPORT_VIEW')
        ? ticketApi.supportTeam(ticket.projectId, ticket.id) : Promise.resolve([]),
    ]);
    // With a support team, only its members are offered. A group without one must not block assignment.
    const ids = new Set(team.map((m) => m.userId));
    return { list: ids.size ? eligible.filter((d) => ids.has(d.userId)) : eligible, fromTeam: ids.size > 0 };
  }, [ticket.projectId, ticket.id]);
  const [selected, setSelected] = useState(null);
  const [comments, setComments] = useState('');
  return (
    <FormDialog title={reassign ? 'Reassign ticket' : 'Assign ticket'} submitLabel={reassign ? 'Reassign' : 'Assign'} onClose={onClose}
      onSubmit={async () => {
        if (!selected) throw new Error('Choose a developer');
        const body = { assigneeId: selected.userId, comments: comments.trim() || undefined };
        await (reassign ? ticketApi.reassign : ticketApi.assign)(ticket.projectId, ticket.id, body);
        onDone();
      }}>
      {developers.error && <Alert type="error">{developers.error}</Alert>}
      {groupName && developers.data && (
        <Alert>{developers.data.fromTeam ? `Showing the support team of ${groupName}.` : `${groupName} has no support team, so all eligible developers are shown.`}</Alert>
      )}
      <Combobox label="Developer" loading={developers.loading} value={selected} onChange={setSelected} autoFocus
        options={(developers.data?.list ?? []).filter((d) => d.userId !== ticket.assignedTo?.id)}
        getLabel={(d) => `${d.fullName} (${d.username})`} getKey={(d) => d.userId} emptyText="No eligible developers" />
      <TextField label="Comments (optional)" multiline rows={2} maxLength={1000} value={comments} onChange={(e) => setComments(e.target.value)} />
    </FormDialog>
  );
}
