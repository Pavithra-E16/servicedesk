import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable, ServerTable } from '../../components/DataTable';
import { TextField } from '../../components/FormFields';
import { PageHeader } from '../../components/PageHeader';
import { Loadable } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { reportApi } from '../../services/reportService';
import { FilterBar, ticketColumns } from '../tickets/TicketListPage';
import { worklogColumns } from '../worklogs/worklogColumns';

export const REPORTS = [
  { id: 'summary', name: 'Ticket summary', kind: 'tickets' },
  { id: 'incident', name: 'Incident report', kind: 'tickets', fixed: { type: 'INCIDENT' } },
  { id: 'problem', name: 'Problem report', kind: 'tickets', fixed: { type: 'PROBLEM' } },
  { id: 'enhancement', name: 'Enhancement report', kind: 'tickets', fixed: { type: 'ENHANCEMENT' } },
  { id: 'status', name: 'Ticket status report', kind: 'tickets' },
  { id: 'priority', name: 'Priority report', kind: 'tickets', fixed: { type: 'INCIDENT' } },
  { id: 'workload', name: 'Developer workload', kind: 'workload' },
  { id: 'worklogs', name: 'Worklog summary', kind: 'worklogs' },
  { id: 'resolution', name: 'Ticket resolution report', kind: 'tickets' },
];

function TicketReport({ filter, report, filters }) {
  const { projectId, project, can } = useProject();
  const navigate = useNavigate();
  const key = JSON.stringify(filter);
  const columns = ticketColumns(project.code).map((column) => ({
    ...column,
    headerName: ({
      ticketType: 'Ticket type',
      summary: 'Issue summary',
      createdDate: 'Created date',
    })[column.field] ?? column.headerName,
    ...(column.field === 'ticketNumber' ? { sortable: false } : {}),
  }));
  return (
    <>
      {/* This endpoint sorts only on id, createdDate, status and ticketType. */}
      <ServerTable queryKey={`${report.id}${key}`} load={(q) => reportApi.tickets(projectId, { ...filter, ...q })} filters={filters}
        exportName={can('REPORT_EXPORT') ? `${project.code} ${report.name}` : undefined}
        excel={() => reportApi.exportProject(projectId, 'tickets', filter, 'xlsx')}
        onRowClick={(t) => navigate(`/projects/${projectId}/tickets/${t.id}`)}
        columns={columns} />
    </>
  );
}

function WorkloadReport({ filter, filters }) {
  const { projectId, project, can } = useProject();
  const state = useAsync(() => reportApi.workload(projectId, filter), [projectId, JSON.stringify(filter)]);
  return (
    <Loadable state={state}>{(rows) => (
      <DataTable rows={rows} getRowId={(r) => r.developerId} filters={filters} exportName={can('REPORT_EXPORT') ? `${project.code} Developer workload` : undefined} columns={[
        { field: 'developerName', headerName: 'Developer', minWidth: 180 },
        { field: 'openTickets', headerName: 'Open', type: 'number', width: 100 },
        { field: 'resolvedTickets', headerName: 'Resolved', type: 'number', width: 110 },
        { field: 'closedTickets', headerName: 'Closed', type: 'number', width: 100 },
        { field: 'loggedHours', headerName: 'Logged hours', type: 'number', width: 130 },
      ]} />
    )}</Loadable>
  );
}

export function ReportsPage() {
  const { projectId, project, can } = useProject();
  const [reportId, setReportId] = useState('summary');
  const [filter, setFilter] = useState({});
  const report = REPORTS.find((r) => r.id === reportId);
  const ticketFilter = { ...filter, ...report.fixed };
  const worklogFilter = { from: filter.createdFrom, to: filter.createdTo };
  const filters = <FilterBar filter={filter} fixed={report.fixed} onChange={setFilter} />;
  return (
    <>
      <PageHeader title="Reports" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: 'Reports' }]} />
      <div className="narrow mb">
        <TextField label="Report" value={reportId} onChange={(e) => { setReportId(e.target.value); setFilter({}); }}
          options={REPORTS.map((r) => ({ value: r.id, label: r.name }))} />
      </div>
      {report.kind === 'worklogs' ? (
        <ServerTable queryKey={JSON.stringify(worklogFilter)}
          exportName={can('REPORT_EXPORT') ? `${project.code} Worklog summary` : undefined}
          excel={() => reportApi.exportProject(projectId, 'worklogs', worklogFilter, 'xlsx')}
          filters={['createdFrom', 'createdTo'].map((k) => (
            <TextField key={k} type="date" label={k === 'createdFrom' ? 'Work date from' : 'Work date to'} value={filter[k] ?? ''}
              onChange={(e) => setFilter({ ...filter, [k]: e.target.value || undefined })} />))}
          load={(q) => reportApi.worklogs(projectId, { ...worklogFilter, ...q })} columns={worklogColumns(projectId)} />
      ) : (
        <>
          {report.id === 'resolution' && <p className="muted mb">Filter by status Resolved or Closed to review resolutions.</p>}
          {report.kind === 'workload'
            ? <WorkloadReport filter={ticketFilter} filters={filters} />
            : <TicketReport key={reportId} report={report} filter={ticketFilter} filters={filters} />}
        </>
      )}
    </>
  );
}
