import { customerSection } from '../../utils/permissions';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CodeChip } from '../../components/Badges';
import { IconButton } from '../../components/Button';
import { ServerTable } from '../../components/DataTable';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { useProject } from '../../hooks/useProject';
import { customerApi } from '../../services/customerService';
import { formatDate } from '../../utils/format';
import { StatusFilter, statusColumn } from './common';
import { CustomerDialog } from './dialogs';

/** The project's business users. They appear here automatically when given the BUSINESS_USER role. */
export function CustomersPage() {
  const { projectId, project, can } = useProject();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null);
  const open = (row) => navigate(`/projects/${projectId}/customers/${row.id}`);
  const load = (page) => customerApi.search(projectId, { ...page, q: q || undefined, status: status || undefined });

  return (
    <>
      <PageHeader title="Customers" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: customerSection(can) }, { label: 'Customers' }]} />
      <ServerTable queryKey={`${projectId}:${q}:${status}:${version}`} load={load} onRowClick={open} exportName={`${project.code} Customers`}
        search={{ value: q, onChange: setQ }} searchPlaceholder="Search by name, email or username…" emptyMessage="No business users in this project"
        filters={<StatusFilter value={status} onChange={setStatus} />}
        initialSort={{ field: 'customerName', sort: 'asc' }}
        columns={[
          { field: 'customerName', headerName: 'Customer (user)', minWidth: 170, sortable: true },
          { field: 'username', headerName: 'Username', width: 160, sortable: true },
          { field: 'contactEmail', headerName: 'Email', minWidth: 200, sortable: true, valueGetter: (_, r) => r.contactEmail || '—' },
          { field: 'customerCode', headerName: 'Code', width: 120, sortable: true, renderCell: ({ row }) => <CodeChip value={row.customerCode} /> },
          { field: 'groupCount', headerName: 'Application groups', width: 150 },
          { field: 'applicationCount', headerName: 'Applications', width: 120 },
          statusColumn,
          { field: 'createdDate', headerName: 'Created date', width: 130, sortable: true, valueFormatter: (v) => formatDate(v) },
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`View ${row.customerName}`} symbol={<SidebarIcon name="eye" size={16} />} onClick={() => open(row)} />
              {can('CUSTOMER_UPDATE') && <IconButton label={`Edit ${row.customerName}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setEditing(row)} />}
            </>) },
        ]} />
      {editing && <CustomerDialog projectId={projectId} customer={editing} onClose={() => setEditing(null)} onDone={() => setVersion((v) => v + 1)} />}
    </>
  );
}
