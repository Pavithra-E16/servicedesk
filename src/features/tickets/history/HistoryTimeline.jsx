import { EmptyState } from '../../../components/States';
import { formatDateTime, label } from '../../../utils/format';

const TITLES = { CREATED: 'Ticket created', AUTO_CLOSED: 'Ticket closed automatically', ATTACHMENT_ADDED: 'Attachment uploaded' };

export function HistoryTimeline({ entries, assignments }) {
  if (entries.length === 0) return <EmptyState message="No activity yet" />;
  // Assignment entries store user ids; resolve them to names from the assignment history.
  const names = new Map(assignments.flatMap((a) => [a.newAssignee, a.previousAssignee]).filter(Boolean).map((u) => [String(u.id), u.name]));
  const change = (e) => {
    if (e.actionType === 'ASSIGNED' || e.actionType === 'REASSIGNED') {
      const show = (id) => (id ? (names.get(id) ?? `User #${id}`) : 'Unassigned');
      return `${show(e.oldValue)} → ${show(e.newValue)}`;
    }
    if (e.actionType === 'RESOLVED') return null;
    if (e.actionType === 'UPDATED') return `${e.comments}: ${e.oldValue} → ${e.newValue}`;
    return [e.oldValue, e.newValue].filter(Boolean).join(' → ') || null;
  };
  return (
    <ol className="timeline">
      {entries.map((e) => (
        <li key={e.id}>
          <p className="bold">{TITLES[e.actionType] ?? label(e.actionType)}</p>
          <p className="muted small">{e.changedBy?.name ?? 'System'} · {formatDateTime(e.changedDate)}</p>
          {change(e) && <p className="pre">{change(e)}</p>}
          {e.comments && e.actionType !== 'UPDATED' && <p className="comment">{e.comments}</p>}
        </li>
      ))}
    </ol>
  );
}
