import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useAppSelector } from '../store';
import { effectivePermissions } from '../utils/permissions';

/** Permissions for the project in the URL, else the selected one. */
export function usePermissions() {
  const me = useAppSelector((s) => s.auth.me);
  const selectedId = useAppSelector((s) => s.project.selectedId);
  const urlId = Number(useParams().projectId) || null;
  const projectId = urlId ?? selectedId;
  const granted = useMemo(() => effectivePermissions(me, projectId), [me, projectId]);
  return { me: me, granted, can: (p) => granted.has(p), projectId };
}

/** For pages under /projects/:projectId. The route guard guarantees the project is accessible. */
export function useProject() {
  const { me, granted, can, projectId } = usePermissions();
  const project = useAppSelector((s) => s.project.items.find((p) => p.id === projectId));
  return { me, granted, can, project, projectId: project.id };
}
