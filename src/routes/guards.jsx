import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { LoadingState } from '../components/States';
import { usePermissions } from '../hooks/useProject';
import { AccessDeniedPage } from '../pages/StatusPages';
import { useAppDispatch, useAppSelector } from '../store';
import { selectProject } from '../store/slices/projectSlice';
import { hasAny } from '../utils/permissions';

export function RequireAuth() {
  const status = useAppSelector((s) => s.auth.status);
  const location = useLocation();
  if (status === 'restoring') return <LoadingState />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function RequirePermission({ any }) {
  const { granted } = usePermissions();
  return hasAny(granted, any) ? <Outlet /> : <AccessDeniedPage />;
}

/**
 * The URL is the source of truth for project context. Pages are keyed by project id, so switching
 * projects remounts them and no data from the previous project can remain on screen.
 */
export function ProjectScope() {
  const projectId = Number(useParams().projectId);
  const allowed = useAppSelector((s) => s.project.items.some((p) => p.id === projectId));
  const selectedId = useAppSelector((s) => s.project.selectedId);
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (allowed && selectedId !== projectId) dispatch(selectProject(projectId));
  }, [allowed, selectedId, projectId, dispatch]);
  if (!allowed) return <AccessDeniedPage message="You do not have access to this project, or it is inactive." />;
  return <Outlet key={projectId} />;
}
