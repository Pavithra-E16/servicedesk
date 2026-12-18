import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActiveBadge, CodeChip } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { ServerTable } from '../../components/DataTable';
import { ConfirmDialog } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { SidebarIcon } from '../../components/SidebarIcon';
import { toast } from '../../components/ToastNotification';
import { projectApi } from '../../services/projectService';
import { useAppDispatch } from '../../store';
import { reloadSession } from '../../store/slices/authSlice';
import { formatDate } from '../../utils/format';
import { ProjectFormDialog } from './ProjectFormDialog';

export function ProjectListPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const reload = () => setVersion((v) => v + 1);
  return (
    <>
      <PageHeader title="Project management" crumbs={[{ label: 'Administration' }, { label: 'Projects' }]} />
      {/* The project list response does not name the project admin; the details page lists members. */}
      <ServerTable queryKey={`${version}`} onRowClick={(p) => navigate(`/admin/projects/${p.id}`)}
        load={(page) => projectApi.search(page)} searchPlaceholder="Search by project name, code, description, status…" exportName="Projects"
        actions={<Button variant="primary" icon="＋" onClick={() => navigate('/admin/projects/new')}>Add Project</Button>}
        columns={[
          { field: 'name', headerName: 'Project name', minWidth: 180, sortable: true },
          { field: 'code', headerName: 'Code', width: 110, sortable: true, renderCell: ({ row }) => <CodeChip value={row.code} /> },
          { field: 'description', headerName: 'Description', minWidth: 180 },
          { field: 'status', headerName: 'Status', width: 110, valueGetter: (_, r) => (r.status === 'ACTIVE' ? 'Active' : 'Inactive'), renderCell: ({ row }) => <ActiveBadge active={row.status === 'ACTIVE'} /> },
          { field: 'createdDate', headerName: 'Created', width: 130, sortable: true, valueFormatter: (v) => formatDate(v) },
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`Members of ${row.code}`} symbol={<SidebarIcon name="users" size={16} />} onClick={() => navigate(`/admin/projects/${row.id}`)} />
              <IconButton label={`Edit ${row.code}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => setEditing(row)} />
              <IconButton label={`${row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${row.code}`} symbol={<SidebarIcon name="power" size={16} />} className={row.status === 'ACTIVE' ? 'is-success' : 'is-danger'} onClick={() => setToggling(row)} />
              <IconButton label={`Delete ${row.code}`} symbol={<SidebarIcon name="trash" size={16} />} className="is-danger" onClick={() => setDeleting(row)} />
            </>) },
        ]} />
      {editing && <ProjectFormDialog project={editing} onClose={() => setEditing(null)} onDone={reload} />}
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.code}`} confirmLabel="Delete" danger
          message={`Delete project ${deleting.name}? Only a project with no tickets, members or notifications can be deleted; otherwise deactivate it instead.`}
          onClose={() => setDeleting(null)} onConfirm={async () => {
            await projectApi.remove(deleting.id);
            toast.success('Project deleted');
            void dispatch(reloadSession());
            reload();
          }} />
      )}
      {toggling && (
        <ConfirmDialog title={`${toggling.status === 'ACTIVE' ? 'Deactivate' : 'Activate'} ${toggling.code}`} confirmLabel="Confirm"
          message={toggling.status === 'ACTIVE' ? "Nobody will be able to work with this project's tickets while it is inactive." : 'Members will regain access to this project.'}
          onClose={() => setToggling(null)} onConfirm={async () => {
            await projectApi.setStatus(toggling.id, toggling.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
            toast.success('Project status updated');
            void dispatch(reloadSession());
            reload();
          }} />
      )}
    </>
  );
}
