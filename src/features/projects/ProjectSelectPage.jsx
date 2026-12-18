import { Link, Navigate } from 'react-router-dom';
import { Chip } from '../../components/Badges';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/States';
import { useAppSelector } from '../../store';
import { label } from '../../utils/format';

/** Entry point: global dashboard for central administrators, else the selected (or only) project. */
export function HomeRedirect() {
  const me = useAppSelector((s) => s.auth.me);
  const { selectedId } = useAppSelector((s) => s.project);
  if (me.globalPermissions.includes('REPORT_CENTRALIZED')) return <Navigate to="/dashboard" replace />;
  return <Navigate to={selectedId ? `/projects/${selectedId}/dashboard` : '/select-project'} replace />;
}

export function ProjectSelectPage() {
  const items = useAppSelector((s) => s.project.items);
  const me = useAppSelector((s) => s.auth.me);
  return (
    <>
      <PageHeader title="Select a project" />
      {items.length === 0 && <EmptyState message="You are not a member of any active project. Ask an administrator for access." />}
      <div className="project-grid">
        {items.map((p) => (
          <Link key={p.id} className="card project-card" to={`/projects/${p.id}/dashboard`}>
            <p className="muted small bold">{p.code}</p>
            <h2>{p.name}</h2>
            <div className="row">
              {me.projects.find((m) => m.projectId === p.id)?.roles.map((r) => <Chip key={r}>{label(r)}</Chip>)}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
