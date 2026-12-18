import { useState } from 'react';
import { ServerTable } from '../../components/DataTable';
import { TextField } from '../../components/FormFields';
import { PageHeader } from '../../components/PageHeader';
import { useProject } from '../../hooks/useProject';
import { worklogApi } from '../../services/worklogService';
import { worklogColumns } from './worklogColumns';

export function WorklogsPage() {
  const { projectId, project, can, me } = useProject();
  const [scope, setScope] = useState(can('WORKLOG_CREATE') ? 'mine' : 'all');
  const [range, setRange] = useState({ from: '', to: '' });
  const [total, setTotal] = useState(null);
  const date = (key, title) => <TextField type="date" label={title} value={range[key]} onChange={(e) => setRange({ ...range, [key]: e.target.value })} />;
  return (
    <>
      <PageHeader title="Worklogs" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: 'Worklogs' }]} />
      <p className="muted mb">To add a worklog, open the ticket and use its Worklogs tab.</p>
      <ServerTable queryKey={`${scope}|${range.from}|${range.to}`} emptyMessage="No worklogs in this period"
        initialSort={{ field: 'workDate', sort: 'desc' }}
        exportName={can('REPORT_EXPORT') ? `${project.code} Worklogs` : undefined}
        filters={<>
          {can('WORKLOG_VIEW') && can('WORKLOG_CREATE') && (
            <TextField label="Show" value={scope} onChange={(e) => setScope(e.target.value)}
              options={[{ value: 'mine', label: 'My worklogs' }, { value: 'all', label: 'All developers' }]} />)}
          {date('from', 'From')}
          {date('to', 'To')}
          <p className="bold push-right">Total hours: {total ?? '—'}</p>
        </>}
        load={async (q) => {
          const params = { ...q, from: range.from || undefined, to: range.to || undefined };
          const result = await (scope === 'mine' ? worklogApi.forDeveloper(projectId, me.id, params) : worklogApi.forProject(projectId, params));
          setTotal(result.totalHours);
          return result.worklogs;
        }}
        columns={worklogColumns(projectId)} />
    </>
  );
}
