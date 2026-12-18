import { StackedChart } from '../../components/Charts';
import { CardGrid, SummaryCard } from '../../components/DashboardCards';
import { DataTable } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { Alert, Loadable } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { reportApi } from '../../services/reportService';
import { userApi } from '../../services/userService';

export function GlobalDashboard() {
  const { can } = usePermissions();
  const state = useAsync(async () => ({
    projects: await reportApi.centralized(),
    users: can('USER_MANAGE') ? (await userApi.search({ size: 1 })).totalElements : null,
  }), []);
  return (
    <>
      <PageHeader title="Global dashboard" crumbs={[{ label: 'Administration' }, { label: 'Dashboard' }]} />
      <Loadable state={state}>{({ projects, users }) => (
        <div className="stack">
          <CardGrid>
            <SummaryCard title="Total projects" value={projects.length} symbol="▣" />
            <SummaryCard title="Active projects" value={projects.filter((p) => p.status === 'ACTIVE').length} tone="success" symbol="✓" />
            {users !== null && <SummaryCard title="Total users" value={users} tone="purple" symbol="☺" />}
            <SummaryCard title="Total tickets" value={projects.reduce((n, p) => n + p.total, 0)} symbol="≡" />
          </CardGrid>
          <StackedChart title="Tickets by project" data={projects.map((p) => ({ ...p, name: p.projectCode }))}
            keys={[{ key: 'open', name: 'Open' }, { key: 'resolved', name: 'Resolved' }, { key: 'closed', name: 'Closed' }]} />
          <DataTable rows={projects} getRowId={(p) => p.projectId} exportName="Project ticket summary" columns={[
            { field: 'projectCode', headerName: 'Code', width: 110 },
            { field: 'projectName', headerName: 'Project', minWidth: 180 },
            { field: 'status', headerName: 'Status', width: 110 },
            { field: 'total', headerName: 'Total', type: 'number', width: 90 },
            { field: 'open', headerName: 'Open', type: 'number', width: 90 },
            { field: 'resolved', headerName: 'Resolved', type: 'number', width: 100 },
            { field: 'closed', headerName: 'Closed', type: 'number', width: 90 },
            { field: 'totalWorklogHours', headerName: 'Hours', type: 'number', width: 90 },
          ]} />
          <Alert>
            Cross-project ticket trends and developer workload are not provided by the backend. Open a project dashboard to see them per project.
          </Alert>
        </div>
      )}</Loadable>
    </>
  );
}
