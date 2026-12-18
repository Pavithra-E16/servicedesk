// Application type and application pickers shown with the ticket list filters.
import { TextField } from '../../components/FormFields';
import { useAsync } from '../../hooks/useAsync';
import { usePermissions } from '../../hooks/useProject';
import { customerApi } from '../../services/customerService';
import { useAppDispatch, useAppSelector } from '../../store';
import { setApplication } from '../../store/slices/ticketSlice';

const unique = (values) => [...new Set(values)].sort();

export function ApplicationFilter({ projectId }) {
  const { can, me } = usePermissions();
  const dispatch = useAppDispatch();
  const value = useAppSelector((s) => (s.ticket.projectId === projectId ? s.ticket.application : undefined)) ?? { type: '', name: '' };
  // Developers limited to their support groups are only offered those groups.
  const ownGroupsOnly = can('TICKET_VIEW_GROUP') && !can('TICKET_VIEW_ALL');
  const groups = useAsync(async () => {
    const found = await customerApi.search(projectId, { status: 'ACTIVE', size: 100, sort: 'customerName,asc' });
    const details = await Promise.all(found.content.map((c) => customerApi.get(projectId, c.id)));
    return details.flatMap((d) => d.applicationGroups ?? [])
      .filter((g) => g.group.status === 'ACTIVE'
        && (!ownGroupsOnly || (g.supportMembers ?? []).some((m) => m.userId === me.id && m.status === 'ACTIVE')))
      .map((g) => ({
        name: g.group.groupName,
        applications: (g.applications ?? []).filter((a) => a.status === 'ACTIVE').map((a) => a.applicationName),
      }));
  }, [projectId, ownGroupsOnly, me.id]).data ?? [];
  if (groups.length === 0) return null;

  const set = (next) => dispatch(setApplication({ projectId, ...next }));
  const names = unique(groups.filter((g) => !value.type || g.name === value.type).flatMap((g) => g.applications));
  return (
    <>
      <TextField label="Application type" value={value.type} placeholderOption="All" options={unique(groups.map((g) => g.name))}
        onChange={(e) => set({ type: e.target.value, name: '' })} />
      <TextField label="Application" value={value.name} placeholderOption="All" options={names}
        onChange={(e) => set({ type: value.type, name: e.target.value })} />
    </>
  );
}
