import { ServerTable } from '../components/DataTable';
import { PageHeader } from '../components/PageHeader';
import { auditApi } from '../services/auditService';
import { formatDateTime, label } from '../utils/format';

export function AuditLogsPage() {
  return (
    <>
      <PageHeader title="Audit logs" crumbs={[{ label: 'Administration' }, { label: 'Audit logs' }]} />
      <ServerTable queryKey="audit" load={auditApi.list} exportName="Audit logs" columns={[
        { field: 'createdDate', headerName: 'When', width: 180, valueFormatter: (v) => formatDateTime(v) },
        { field: 'action', headerName: 'Action', width: 220, valueFormatter: (v) => label(v) },
        { field: 'entityType', headerName: 'Entity', width: 110, valueFormatter: (v) => label(v) },
        { field: 'entityId', headerName: 'Entity ID', width: 90 },
        { field: 'projectId', headerName: 'Project ID', width: 95 },
        { field: 'actorId', headerName: 'Actor ID', width: 90 },
        { field: 'details', headerName: 'Details', minWidth: 220 },
      ]} />
    </>
  );
}
