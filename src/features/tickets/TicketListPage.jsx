import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CodeChip, PriorityBadge, StatusBadge } from '../../components/Badges';
import { Button, IconButton } from '../../components/Button';
import { loadAll, ServerTable } from '../../components/DataTable';
import { Dropdown, MenuItem } from '../../components/Dropdown';
import { ConfirmDialog } from '../../components/Modal';
import { toast } from '../../components/ToastNotification';
import { SidebarIcon } from '../../components/SidebarIcon';
import { TextField } from '../../components/FormFields';
import { PageHeader } from '../../components/PageHeader';
import { PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from '../../constants';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { reportApi } from '../../services/reportService';
import { ticketApi } from '../../services/ticketService';
import { useAppDispatch, useAppSelector } from '../../store';
import { setApplication, setFilter } from '../../store/slices/ticketSlice';
import { formatDate, label } from '../../utils/format';
import { ticketActions } from '../../utils/permissions';
import { ApplicationFilter } from './ApplicationFilter';
import { eligibleDevelopers } from './assignment/eligibleDevelopers';
import { ticketScope } from '../../utils/permissions';

export function FilterBar({ filter, onChange, fixed = {}, dateOnly = false }) {
  const { projectId, can } = useProject();
  const developers = useAsync(() => (!dateOnly && can('MEMBER_VIEW') ? eligibleDevelopers(projectId) : Promise.resolve([])), [projectId]);
  const set = (key, value) => onChange({ ...filter, [key]: value || undefined });
  const select = (key, title, options) => !fixed[key] && (
    <TextField label={title} value={filter[key] ?? ''} onChange={(e) => set(key, e.target.value)} options={options} placeholderOption="All" />
  );
  const date = (key, title) => <TextField type="date" label={title} value={filter[key] ?? ''} onChange={(e) => set(key, e.target.value)} />;
  return (
    <>
      {!dateOnly && select('type', 'Type', TICKET_TYPES)}
      {!dateOnly && select('status', 'Status', TICKET_STATUSES)}
      {!dateOnly && select('priority', 'Priority', PRIORITIES.map((p) => ({ value: p, label: p })))}
      {!dateOnly && !fixed.developerId && !fixed.unassigned && !!developers.data?.length && (
        <TextField label="Developer" value={filter.developerId ?? ''} placeholderOption="All"
          onChange={(e) => onChange({ ...filter, developerId: Number(e.target.value) || undefined })}
          options={developers.data.map((d) => ({ value: d.userId, label: d.fullName }))} />
      )}
      {date('createdFrom', dateOnly ? 'From' : 'Created from')}
      {date('createdTo', dateOnly ? 'To' : 'Created to')}
      <Button className="btn-clear" icon={<SidebarIcon name="filter" size={16} />} onClick={() => onChange({})}>Clear Filters</Button>
    </>
  );
}

// The backend's list response has no "updated date", so that column is not shown.
export function ticketColumns(projectCode) {
  return [
    { field: 'ticketNumber', headerName: 'Ticket number', width: 185, sortable: true, renderCell: ({ row }) => <CodeChip value={row.ticketNumber} /> },
    { field: 'ticketType', headerName: 'Ticket type', width: 110, sortable: true, valueGetter: (_, row) => label(row.type) },
    { field: 'summary', headerName: 'Issue summary', minWidth: 160 },
    { field: 'project', headerName: 'Project', width: 90, valueGetter: () => projectCode },
    { field: 'priority', headerName: 'Priority', width: 85, valueGetter: (_, row) => row.priority ?? '', renderCell: ({ row }) => <PriorityBadge priority={row.priority} /> },
    { field: 'status', headerName: 'Status', width: 120, sortable: true, valueGetter: (_, row) => label(row.status), renderCell: ({ row }) => <StatusBadge status={row.status} /> },
    { field: 'createdBy', headerName: 'Reported by', width: 120, valueGetter: (_, row) => row.createdBy?.name ?? '—' },
    { field: 'assignedTo', headerName: 'Assigned developer', width: 150, valueGetter: (_, row) => row.assignedTo?.name ?? 'Unassigned' },
    { field: 'createdDate', headerName: 'Created date', width: 115, sortable: true, valueFormatter: (v) => formatDate(v) },
  ];
}

/**
 * The list response has no customer classification, so it is read from each ticket's detail and kept
 * while the page is open, which stops searching and paging from asking again.
 */
function useTicketContexts(projectId) {
  const cache = useRef(new Map());
  return (id) => {
    const key = `${projectId}:${id}`;
    if (!cache.current.has(key)) {
      cache.current.set(key, ticketApi.get(projectId, id).then((t) => t.customerContext ?? null)
        .catch(() => { cache.current.delete(key); return null; }));
    }
    return cache.current.get(key);
  };
}

const TYPE_OF = { incidents: 'INCIDENT', problems: 'PROBLEM', enhancements: 'ENHANCEMENT' };

export function TicketListPage({ view }) {
  const { projectId, project, can, me, granted } = useProject();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const stored = useAppSelector((s) => (s.ticket.projectId === projectId ? s.ticket.filters[view] : undefined));
  const filter = stored ?? {};
  const fixed = view === 'unassigned' ? { unassigned: true } : view === 'mine' ? { developerId: me.id }
    : TYPE_OF[view] ? { type: TYPE_OF[view] } : {};
  // Free-text search runs in the browser over every column, so drop any stale server-side filters.
  const { q, type: _t, status: _s, priority: _p, developerId: _d, ...dates } = filter;
  const query = { ...dates, ...fixed };
  const type = TYPE_OF[view];
  const title = { all: ticketScope(can), incidents: 'Incidents', problems: 'Problems',
    enhancements: 'Enhancements', unassigned: 'Unassigned tickets', mine: 'My assigned tickets' }[view];
  const location = useLocation();
  const addTicket = (t) => navigate(`/projects/${projectId}/${t.toLowerCase()}s/new`, { state: { returnTo: location.pathname } });
  const exportable = can('REPORT_VIEW') && can('REPORT_EXPORT');
  const creatable = (type ? [type] : view === 'all' ? TICKET_TYPES : []).filter((t) => can(`TICKET_CREATE_${t}`));
  const open = (t, edit = false) => navigate(`/projects/${projectId}/tickets/${t.id}${edit ? '?edit=1' : ''}`);
  const [deleting, setDeleting] = useState(null);
  const [version, setVersion] = useState(0);
  const contextOf = useTicketContexts(projectId);
  // Everyone sees the columns; only the filter needs permission to read customers.
  const filterable = can('CUSTOMER_VIEW');
  const application = useAppSelector((s) => (s.ticket.projectId === projectId ? s.ticket.application : undefined));
  const narrowed = filterable && !!(application?.type || application?.name);
  const search = async (page) => {
    const result = await ticketApi.search(projectId, { ...query, ...page });
    return { ...result, content: await Promise.all(result.content.map(async (t) => ({ ...t, context: await contextOf(t.id) }))) };
  };
  // The ticket API cannot filter by application, so a narrowed list reads every ticket and pages them here.
  const load = async (page) => {
    if (!narrowed) return search(page);
    const found = (await loadAll(search, page.sort)).filter((t) =>
      (!application.type || t.context?.applicationGroupName === application.type)
      && (!application.name || t.context?.applicationName === application.name));
    return { content: found.slice(page.page * page.size, (page.page + 1) * page.size), totalElements: found.length, totalPages: Math.ceil(found.length / page.size) };
  };
  const change = (next) => {
    dispatch(setFilter({ projectId, view, filter: next }));
    // "Clear Filters" sends an empty filter.
    if (Object.keys(next).length === 0) dispatch(setApplication({ projectId, type: '', name: '' }));
  };

  const add = creatable.length === 1 ? (
    <Button variant="primary" icon="＋" onClick={() => addTicket(creatable[0])}>Add {type ? label(type) : 'Ticket'}</Button>
  ) : creatable.length > 1 && (
    <Dropdown trigger={(props) => <Button {...props} variant="primary" icon="＋">Add Ticket</Button>}>
      {(close) => creatable.map((t) => <MenuItem key={t} onClick={() => { close(); addTicket(t); }}>{label(t)}</MenuItem>)}
    </Dropdown>
  );

  const actions = {
    field: 'actions', headerName: 'Actions',
    renderCell: ({ row }) => (
      <>
        <IconButton label={`View ${row.ticketNumber}`} symbol={<SidebarIcon name="eye" size={17} />} onClick={() => open(row)} />
        {ticketActions(row, granted, me.id).edit && (
          <IconButton label={`Edit ${row.ticketNumber}`} symbol={<SidebarIcon name="edit" size={16} />} onClick={() => open(row, true)} />)}
        {can('TICKET_DELETE') && <IconButton label={`Delete ${row.ticketNumber}`} symbol={<SidebarIcon name="trash" size={16} />} onClick={() => setDeleting(row)} />}
      </>
    ),
  };
  const classification = [
    { field: 'project', headerName: 'Project', width: 130, valueGetter: () => project.name },
    { field: 'applicationType', headerName: 'Application type', width: 150, valueGetter: (_, row) => row.context?.applicationGroupName ?? '—' },
    { field: 'application', headerName: 'Application', width: 150, valueGetter: (_, row) => row.context?.applicationName ?? '—' },
  ];
  // A single-type list needs no type column.
  const columns = [...ticketColumns(project.code).filter((c) => c.field !== 'project' && !(type && c.field === 'ticketType'))
    .flatMap((c) => (c.field === 'summary' ? [c, ...classification] : [c])), actions];

  return (
    <>
      <PageHeader title={title} crumbs={[{ label: project.code, to: `/projects/${projectId}/dashboard` }, { label: title }]} />
      <ServerTable queryKey={`${view}:${JSON.stringify(query)}:${JSON.stringify(application)}:${version}`} emptyMessage="No tickets match"
        searchPlaceholder="Search by ticket number, summary, application, status, user…"
        filters={(
          <>
            {filterable && <ApplicationFilter projectId={projectId} />}
            <FilterBar filter={filter} fixed={fixed} onChange={change} dateOnly />
          </>
        )}
        exportName={exportable ? `${project.code} ${title}` : undefined}
        excel={narrowed ? undefined : () => reportApi.exportProject(projectId, 'tickets', query, 'xlsx')}
        actions={add}
        initialSort={{ field: 'createdDate', sort: 'desc' }}
        load={load} onRowClick={(t) => open(t)}
        columns={columns} />
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.ticketNumber}`} confirmLabel="Delete"
          message="This removes the ticket from every list. It cannot be deleted while it has worklogs or linked problems."
          onClose={() => setDeleting(null)} onConfirm={async () => {
            await ticketApi.remove(projectId, deleting.id);
            toast.success('Ticket deleted');
            setVersion((v) => v + 1);
          }} />
      )}
    </>
  );
}
