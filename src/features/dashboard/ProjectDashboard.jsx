import { useNavigate } from 'react-router-dom';
import { CodeChip, PriorityBadge, StatusBadge } from '../../components/Badges';
import { CategoryChart, StackedChart, TrendChart } from '../../components/Charts';
import { CardGrid, SummaryCard } from '../../components/DashboardCards';
import { DataTable, loadAll } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, Loadable } from '../../components/States';
import { PRIORITIES, PRIORITY_COLORS, STATUS_COLORS, TICKET_STATUSES, TICKET_TYPES } from '../../constants';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { notificationApi } from '../../services/notificationService';
import { reportApi } from '../../services/reportService';
import { ticketApi } from '../../services/ticketService';
import { formatDateTime, label } from '../../utils/format';
import { ANY_TICKET_VIEW, STAFF_TICKET_VIEW } from '../../utils/permissions';
import { useOpenNotification } from '../notifications/useOpenNotification';

function DashboardCharts({ data }) {
  return (
    <div className="grid-2 mb">
      <CategoryChart title="Ticket status overview" colors={TICKET_STATUSES.map((s) => STATUS_COLORS[s])}
        data={TICKET_STATUSES.map((s) => ({ name: label(s), value: data.byStatus[s] ?? 0 }))} />
      <CategoryChart title="Priority distribution (incidents)" colors={PRIORITIES.map((p) => PRIORITY_COLORS[p])}
        data={PRIORITIES.map((p) => ({ name: p, value: data.byPriority[p] ?? 0 }))} />
      <CategoryChart title="Tickets by type" data={TICKET_TYPES.map((t) => ({ name: label(t), value: data.byType[t] ?? 0 }))} />
      <StackedChart title="Developer workload" data={data.developerWorkload.map((d) => ({ ...d, name: d.developerName }))}
        keys={[{ key: 'openTickets', name: 'Open' }, { key: 'resolvedTickets', name: 'Resolved' }, { key: 'closedTickets', name: 'Closed' }]} />
      <TrendChart title="Tickets created (recent days)" data={data.createdOverTime} />
      <TrendChart title="Tickets resolved (recent days)" data={data.resolvedOverTime} />
    </div>
  );
}

function TicketWidget({ title, filter, sort = 'createdDate,desc' }) {
  const { projectId } = useProject();
  const navigate = useNavigate();
  const state = useAsync(() => ticketApi.search(projectId, { ...filter, size: 5, sort }), [projectId]);
  return (
    <section>
      <h3 className="card-title">{title}</h3>
      <Loadable state={state}>{(page) => (
        <DataTable compact rows={page.content} emptyMessage="No tickets" onRowClick={(t) => navigate(`/projects/${projectId}/tickets/${t.id}`)}
          columns={[
            { field: 'ticketNumber', headerName: 'Ticket', width: 170, renderCell: ({ row }) => <CodeChip value={row.ticketNumber} /> },
            { field: 'summary', headerName: 'Summary', minWidth: 120 },
            { field: 'priority', headerName: 'Priority', width: 80, renderCell: ({ row }) => <PriorityBadge priority={row.priority} /> },
            { field: 'status', headerName: 'Status', width: 120, renderCell: ({ row }) => <StatusBadge status={row.status} /> },
          ]} />
      )}</Loadable>
    </section>
  );
}

/** There is no project activity endpoint, so this shows the user's own notifications for the project. */
function RecentActivity() {
  const { projectId } = useProject();
  const open = useOpenNotification();
  const state = useAsync(
    () => notificationApi.list({ size: 50, sort: 'id,desc' }).then((r) => r.content.filter((n) => n.projectId === projectId).slice(0, 6)),
    [projectId]);
  return (
    <section>
      <h3 className="card-title">Recent activity</h3>
      <div className="card card-body">
        <Loadable state={state}>{(items) => items.length === 0 ? <EmptyState message="No recent activity for you" /> : (
          <ul className="activity">
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" className="btn btn-link" onClick={() => void open(n)}>{n.message}</button>
                <span className="muted small">{formatDateTime(n.createdDate)}</span>
              </li>
            ))}
          </ul>
        )}</Loadable>
      </div>
    </section>
  );
}

function Metrics() {
  const { projectId } = useProject();
  const state = useAsync(() => reportApi.dashboard(projectId), [projectId]);
  const tickets = `/projects/${projectId}/tickets`;
  return (
    <Loadable state={state}>{(d) => (
      <>
        <CardGrid>
          <SummaryCard title="Total tickets" value={d.total} to={tickets} symbol="≡" />
          <SummaryCard title="Open tickets" value={d.open} symbol="○" />
          <SummaryCard title="In progress" value={d.inProgress} tone="warning" symbol="◐" />
          <SummaryCard title="Resolved" value={d.resolved} tone="success" symbol="✓" />
          <SummaryCard title="Closed" value={d.closed} tone="neutral" symbol="●" />
          <SummaryCard title="High priority (P1)" value={d.byPriority.P1 ?? 0} tone="danger" symbol="!" />
          <SummaryCard title="New" value={d.byStatus.NEW ?? 0} symbol="＋" />
          <SummaryCard title="Assigned" value={d.assigned} tone="purple" symbol="◉" />
          <SummaryCard title="Unassigned (open)" value={d.unassigned} to={`${tickets}/unassigned`} tone="warning" symbol="?" />
          <SummaryCard title="Incidents" value={d.incidents} symbol="⚠" />
          <SummaryCard title="Problems" value={d.problems} symbol="?" />
          <SummaryCard title="Enhancements" value={d.enhancements} symbol="✦" />
          <SummaryCard title="Worklog hours" value={d.totalWorklogHours} tone="neutral" symbol="◷" />
        </CardGrid>
        <DashboardCharts data={d} />
      </>
    )}</Loadable>
  );
}

/**
 * Business users have no DASHBOARD_VIEW, so the dashboard endpoint is closed to them. Their cards are
 * counted from the tickets the list endpoint returns for them (their own), which is all they may see.
 */
function MyMetrics() {
  const { projectId } = useProject();
  const state = useAsync(async () => {
    const rows = await loadAll((page) => ticketApi.search(projectId, page), 'createdDate,desc');
    const count = (fn) => rows.filter(fn).length;
    const status = (s) => count((t) => t.status === s);
    const type = (x) => count((t) => t.type === x);
    return {
      total: rows.length,
      open: count((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED'),
      byStatus: Object.fromEntries(TICKET_STATUSES.map((s) => [s, status(s)])),
      byType: Object.fromEntries(TICKET_TYPES.map((x) => [x, type(x)])),
      p1: count((t) => t.priority === 'P1'),
    };
  }, [projectId]);
  const tickets = `/projects/${projectId}/tickets`;
  return (
    <Loadable state={state}>{(d) => (
      <>
        <CardGrid>
          <SummaryCard title="Total tickets" value={d.total} to={tickets} symbol="≡" />
          <SummaryCard title="Open tickets" value={d.open} symbol="○" />
          <SummaryCard title="New" value={d.byStatus.NEW} symbol="＋" />
          <SummaryCard title="Assigned" value={d.byStatus.ASSIGNED} tone="purple" symbol="◉" />
          <SummaryCard title="In progress" value={d.byStatus.IN_PROGRESS} tone="warning" symbol="◐" />
          <SummaryCard title="Resolved" value={d.byStatus.RESOLVED} tone="success" symbol="✓" />
          <SummaryCard title="Closed" value={d.byStatus.CLOSED} tone="neutral" symbol="●" />
          <SummaryCard title="High priority (P1)" value={d.p1} tone="danger" symbol="!" />
          <SummaryCard title="Incidents" value={d.byType.INCIDENT} symbol="⚠" />
          <SummaryCard title="Problems" value={d.byType.PROBLEM} symbol="?" />
          <SummaryCard title="Enhancements" value={d.byType.ENHANCEMENT} symbol="✦" />
        </CardGrid>
        <div className="grid-2 mb">
          <CategoryChart title="My ticket status overview" colors={TICKET_STATUSES.map((s) => STATUS_COLORS[s])}
            data={TICKET_STATUSES.map((s) => ({ name: label(s), value: d.byStatus[s] }))} />
          <CategoryChart title="My tickets by type" data={TICKET_TYPES.map((x) => ({ name: label(x), value: d.byType[x] }))} />
        </div>
      </>
    )}</Loadable>
  );
}

export function ProjectDashboard() {
  const { can, me, project } = useProject();
  return (
    <>
      <PageHeader title={`${project.name} dashboard`} crumbs={[{ label: project.code }, { label: 'Dashboard' }]} />
      {can('DASHBOARD_VIEW') ? <Metrics /> : ANY_TICKET_VIEW.some(can) && <MyMetrics />}
      <div className="grid-2">
        <TicketWidget title={STAFF_TICKET_VIEW.some(can) ? 'Recent tickets' : 'My recent tickets'} filter={{}} />
        <RecentActivity />
        {can('TICKET_BE_ASSIGNED') && <TicketWidget title="Assigned to me" filter={{ developerId: me.id }} />}
        {STAFF_TICKET_VIEW.some(can) && <TicketWidget title="Unassigned tickets" filter={{ unassigned: true }} />}
        <TicketWidget title="Recently resolved" filter={{ status: 'RESOLVED' }} sort="resolvedDate,desc" />
      </div>
    </>
  );
}
