import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton } from '../../components/Button';
import { ServerTable } from '../../components/DataTable';
import { ConfirmDialog } from '../../components/Modal';
import { SidebarIcon } from '../../components/SidebarIcon';
import { toast } from '../../components/ToastNotification';
import { useProject } from '../../hooks/useProject';
import { worklogApi } from '../../services/worklogService';
import { WorklogDialog } from './WorklogDialog';
import { worklogColumns } from './worklogColumns';

export function TicketWorklogs({ ticket, onChanged }) {
  const { projectId, can, me } = useProject();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [version, setVersion] = useState(0);
  const open = ticket.status !== 'CLOSED';
  const editable = (w) => open && (can('WORKLOG_MANAGE_ALL') || (can('WORKLOG_CREATE') && w.developer.id === me.id));
  const changed = () => { setVersion((v) => v + 1); onChanged(); };
  return (
    <div className="stack">
      <p className="bold">Total hours on this ticket: {ticket.totalHours}</p>
      <ServerTable queryKey={`${ticket.id}-${version}`} emptyMessage="No work logged"
        exportName={can('REPORT_EXPORT') ? `${ticket.ticketNumber} worklogs` : undefined}
        actions={open && can('WORKLOG_CREATE') && <Button variant="primary" icon="＋" onClick={() => navigate(`/projects/${projectId}/tickets/${ticket.id}/worklogs/new`)}>Add worklog</Button>}
        load={async (q) => (await worklogApi.forTicket(projectId, ticket.id, q)).worklogs}
        columns={[...worklogColumns(), { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => editable(row) && (
          <>
            <IconButton label="Edit worklog" symbol="✎" onClick={() => setEditing(row)} />
            <IconButton label="Delete worklog" symbol={<SidebarIcon name="trash" size={16} />} onClick={() => setRemoving(row)} />
          </>) }]} />
      {editing && <WorklogDialog ticketId={ticket.id} worklog={editing} onClose={() => setEditing(null)} onDone={changed} />}
      {removing && <ConfirmDialog title="Delete worklog" confirmLabel="Delete" message="Delete this worklog entry?" onClose={() => setRemoving(null)}
        onConfirm={async () => { await worklogApi.remove(projectId, removing.id); toast.success('Worklog deleted'); changed(); }} />}
    </div>
  );
}
