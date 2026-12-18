import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { DataTable } from '../../components/DataTable';
import { Fields } from '../../components/Fields';
import { ConfirmDialog } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert, Loadable } from '../../components/States';
import { Tabs } from '../../components/Tabs';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { ticketApi } from '../../services/ticketService';
import { formatDate, formatDateTime, label } from '../../utils/format';
import { ticketActions } from '../../utils/permissions';
import { AttachmentsPanel } from '../attachments/AttachmentsPanel';
import { TicketWorklogs } from '../worklogs/TicketWorklogs';
import { EditTicketDialog } from './EditTicketDialog';
import { HistoryTimeline } from './history/HistoryTimeline';
import { AutoCloseNotice } from './workflow/AutoCloseNotice';
import { WorkflowActions } from './workflow/WorkflowActions';

function TypeDetails({ ticket }) {
  const d = ticket.details ?? {};
  const incident = useAsync(
    () => (d.incidentTicketId ? ticketApi.get(ticket.projectId, d.incidentTicketId) : Promise.resolve(null)),
    [ticket.projectId, d.incidentTicketId]);
  if (ticket.type === 'INCIDENT') {
    return <Fields items={[['Incident date', formatDate(d.incidentDate)], ['Users impacted', d.usersImpacted], ['Priority', <PriorityBadge priority={d.priority} />]]} />;
  }
  if (ticket.type === 'PROBLEM') {
    return <Fields items={[
      ['Problem date', formatDate(d.problemDate)], ['Users impacted', d.usersImpacted], ['Classification', d.classification],
      ['Incident reference', d.incidentTicketId
        ? <Link to={`/projects/${ticket.projectId}/tickets/${d.incidentTicketId}`}>{incident.data?.ticketNumber ?? 'Open incident'}</Link> : 'None'],
    ]} />;
  }
  return <Fields items={[['Enhancement date', formatDate(d.enhancementDate)]]} />;
}

function Detail({ ticket, history, assignments, reload }) {
  const { project, can, granted, me } = useProject();
  const [search, setSearch] = useSearchParams();
  const actions = ticketActions(ticket, granted, me.id);
  const navigate = useNavigate();
  const location = useLocation();
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState(search.get('tab') ?? 'overview');
  const editing = search.get('edit') === '1' && actions.edit;
  const latest = assignments.at(-1);
  return (
    <>
      <PageHeader title={ticket.ticketNumber}
        // Back to wherever the user came from; a ticket opened directly (new tab, shared link) goes to the ticket list.
        onBack={() => (location.key === 'default' ? navigate(`/projects/${project.id}/tickets`) : navigate(-1))}
        crumbs={[{ label: project.code, to: `/projects/${project.id}/dashboard` }, { label: 'Tickets', to: `/projects/${project.id}/tickets` }, { label: ticket.ticketNumber }]}
        actions={<>
          {actions.edit && <Button icon="✎" onClick={() => setSearch({ edit: '1' }, { replace: true })}>Edit</Button>}
          {actions.remove && <IconButton label="Delete ticket" symbol={<SidebarIcon name="trash" size={17} />} className="is-bordered is-danger" onClick={() => setDeleting(true)} />}
          <WorkflowActions ticket={ticket} actions={actions} onChanged={reload} />
        </>} />
      <div className="stack mb">
        <div className="row">
          <StatusBadge status={ticket.status} />
          {ticket.details?.priority && <PriorityBadge priority={ticket.details.priority} />}
          <h2>{ticket.summary}</h2>
        </div>
        {ticket.status === 'RESOLVED' && ticket.autoCloseDate && <AutoCloseNotice autoCloseDate={ticket.autoCloseDate} />}
        {ticket.status === 'CLOSED' && <Alert>This ticket was closed {formatDateTime(ticket.closedDate)} and can no longer be changed.</Alert>}
      </div>
      <p className="muted small mb">Choose a tab below to review ticket information and activity.</p>
      <Tabs value={tab} onChange={setTab} tabs={[
        ['overview', 'Overview'], ['details', 'Details'], ['assignment', 'Assignment'],
        can('WORKLOG_VIEW') && ['worklogs', 'Worklogs'], ['attachments', 'Attachments'], ['history', 'Ticket History'],
      ]} />
      {tab === 'overview' && (
        <div className="card card-body stack">
          <Fields items={[
            ['Ticket number', ticket.ticketNumber], ['Ticket type', label(ticket.type)], ['Project', `${project.code} — ${project.name}`],
            ...(ticket.customerContext ? [
              ['Application Type', ticket.customerContext.applicationGroupName ?? '—'], ['Application', ticket.customerContext.applicationName ?? '—'],
            ] : []),
            ['Status', label(ticket.status)], ['Priority', ticket.details?.priority], ['Created by', ticket.createdBy?.name],
            ['Created', formatDateTime(ticket.createdDate)], ['Assigned to', ticket.assignedTo?.name ?? 'Unassigned'],
            ['Updated', formatDateTime(ticket.updatedDate)], ['Resolved', formatDateTime(ticket.resolvedDate)],
            ['Resolved by', ticket.resolvedBy?.name], ['Auto-close date', formatDateTime(ticket.autoCloseDate)],
            ...(ticket.reopenedDate ? [['Last reopened', `${formatDateTime(ticket.reopenedDate)} by ${ticket.reopenedBy?.name}`], ['Reopen reason', ticket.reopenReason]] : []),
          ]} />
          <div>
            <p className="muted small">Description</p>
            <p className="pre">{ticket.description}</p>
          </div>
        </div>
      )}
      {tab === 'details' && <div className="card card-body"><TypeDetails ticket={ticket} /></div>}
      {tab === 'assignment' && (
        <div className="stack">
          <div className="card card-body">
            <Fields items={[['Current assignee', ticket.assignedTo?.name ?? 'Unassigned'], ['Assigned by', latest?.assignedBy.name], ['Assignment date', formatDateTime(latest?.assignedDate)]]} />
          </div>
          <DataTable rows={assignments} emptyMessage="Never assigned" exportName={can('REPORT_EXPORT') ? `${ticket.ticketNumber} assignments` : undefined} columns={[
            { field: 'previousAssignee', headerName: 'From', width: 170, valueGetter: (_, r) => r.previousAssignee?.name ?? '—' },
            { field: 'newAssignee', headerName: 'To', width: 170, valueGetter: (_, r) => r.newAssignee.name },
            { field: 'assignedBy', headerName: 'Assigned by', width: 170, valueGetter: (_, r) => r.assignedBy.name },
            { field: 'assignedDate', headerName: 'Date', width: 180, valueFormatter: (v) => formatDateTime(v) },
            { field: 'comments', headerName: 'Comments', minWidth: 180 },
          ]} />
        </div>
      )}
      {tab === 'worklogs' && <TicketWorklogs ticket={ticket} onChanged={reload} />}
      {tab === 'attachments' && <AttachmentsPanel ticket={ticket} onChanged={reload} />}
      {tab === 'history' && <div className="card card-body"><HistoryTimeline entries={history} assignments={assignments} /></div>}
      {deleting && (
        <ConfirmDialog title={`Delete ${ticket.ticketNumber}`} confirmLabel="Delete"
          message="This removes the ticket from every list. It cannot be deleted while it has worklogs or linked problems."
          onClose={() => setDeleting(false)} onConfirm={async () => {
            await ticketApi.remove(ticket.projectId, ticket.id);
            toast.success('Ticket deleted');
            navigate(`/projects/${ticket.projectId}/tickets`, { replace: true });
          }} />
      )}
      {editing && <EditTicketDialog ticket={ticket} onClose={() => setSearch({}, { replace: true })} onDone={reload} />}
    </>
  );
}

function TicketLoader({ ticketId }) {
  const { projectId } = useProject();
  const state = useAsync(async () => {
    const [ticket, history, assignments] = await Promise.all([
      ticketApi.get(projectId, ticketId), ticketApi.history(projectId, ticketId), ticketApi.assignments(projectId, ticketId),
    ]);
    return { ticket, history, assignments };
  }, [projectId, ticketId]);
  return <Loadable state={state}>{(d) => <Detail {...d} reload={state.reload} />}</Loadable>;
}

export function TicketDetailPage() {
  const ticketId = Number(useParams().ticketId);
  // Keyed so that following a link to another ticket never shows the previous one while loading.
  return <TicketLoader key={ticketId} ticketId={ticketId} />;
}
