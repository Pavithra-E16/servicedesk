import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/format';

export const worklogColumns = (projectId) => [
  // The worklog response carries only the ticket id, not its number.
  ...(projectId ? [{ field: 'ticketId', headerName: 'Ticket', width: 110, renderCell: ({ row }) => <Link to={`/projects/${projectId}/tickets/${row.ticketId}`}>Open ticket</Link> }] : []),
  { field: 'developer', headerName: 'Developer', width: 160, valueGetter: (_, r) => r.developer.name },
  { field: 'workDate', headerName: 'Work date', width: 130, sortable: true, valueFormatter: (v) => formatDate(v) },
  { field: 'startTime', headerName: 'Start', width: 80, valueFormatter: (v) => v.slice(0, 5) },
  { field: 'endTime', headerName: 'End', width: 80, valueFormatter: (v) => v.slice(0, 5) },
  { field: 'totalHours', headerName: 'Hours', width: 90, type: 'number', sortable: true },
  { field: 'description', headerName: 'Description', minWidth: 220 },
];
