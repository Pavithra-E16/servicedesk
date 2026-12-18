import { useNavigate, useParams } from 'react-router-dom';
import { FormPage } from '../../components/Modal';
import { useProject } from '../../hooks/useProject';
import { WorklogDialog } from './WorklogDialog';

export function WorklogCreatePage() {
  const { projectId, ticketId } = useParams();
  const navigate = useNavigate();
  const { project } = useProject();
  const ticket = `/projects/${projectId}/tickets/${ticketId}`;
  return (
    <WorklogDialog ticketId={Number(ticketId)} Shell={FormPage} crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: 'Ticket', to: ticket }, { label: 'Add worklog' }]}
      onClose={() => navigate(`${ticket}?tab=worklogs`)} onDone={() => {}} />
  );
}
