import { useNavigate, useParams } from 'react-router-dom';
import { Fields } from '../../components/Fields';
import { PageHeader } from '../../components/PageHeader';
import { Alert, Loadable } from '../../components/States';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { projectApi } from '../../services/projectService';
import { formatDateTime, label } from '../../utils/format';
import { FormPage } from '../../components/Modal';
import { AddMemberForm, MembersPanel } from './MembersPanel';
import { ProjectFormDialog } from './ProjectFormDialog';

export function ProjectCreatePage() {
  const navigate = useNavigate();
  return <ProjectFormDialog Shell={FormPage} crumbs={[{ label: 'Administration' }, { label: 'Projects', to: '/projects' }, { label: 'New project' }]}
    onClose={() => navigate('/projects')} onDone={() => {}} />;
}

export function MemberAddPage() {
  const { projectId, project } = useProject();
  const back = `/projects/${projectId}/members`;
  return <AddMemberForm projectId={projectId} backTo={back} crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: 'Members', to: back }, { label: 'Add member' }]} />;
}

export function AdminMemberAddPage() {
  const id = Number(useParams().id);
  const back = `/admin/projects/${id}`;
  return <AddMemberForm projectId={id} backTo={back} crumbs={[{ label: 'Administration' }, { label: 'Projects', to: '/projects' }, { label: 'Project', to: back }, { label: 'Add member' }]} />;
}

export function MembersPage() {
  const { project, projectId } = useProject();
  return (
    <>
      <PageHeader title="Project members" crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: 'Members' }]} />
      <MembersPanel projectId={projectId} addPath={`/projects/${projectId}/members/new`} />
    </>
  );
}

/** Administrator view; unlike /projects/:id it also works for inactive projects. */
export function ProjectDetailPage() {
  const id = Number(useParams().id);
  const state = useAsync(() => projectApi.get(id), [id]);
  return (
    <Loadable state={state}>{(p) => (
      <>
        <PageHeader title={p.name} crumbs={[{ label: 'Projects', to: '/projects' }, { label: p.code }]} />
        <div className="card card-body mb">
          <Fields items={[['Code', p.code], ['Status', label(p.status)], ['Time zone', p.timeZone],
            ['Overnight worklogs', p.allowOvernightWorklogs ? 'Allowed' : 'Not allowed'], ['Created', formatDateTime(p.createdDate)],
            ['Updated', formatDateTime(p.updatedDate)], ['Description', p.description]]} />
        </div>
        <h2 className="card-title">Members and project administrators</h2>
        {p.status === 'ACTIVE' ? <MembersPanel key={p.id} projectId={p.id} /> : <Alert>Activate the project to manage its members.</Alert>}
      </>
    )}</Loadable>
  );
}
